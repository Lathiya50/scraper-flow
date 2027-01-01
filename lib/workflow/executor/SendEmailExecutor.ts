import { ExecutionEnvironment } from "@/types/executor";
import { SendEmailTask } from "../task/SendEmail";
import * as nodemailer from "nodemailer";
import { isGuardActive, pickConnectAddress, resolvePublicHost } from "../urlGuard";
import { parseEmailAttachments } from "./emailAttachments";

const MAX_TO_LENGTH = 1000;
// nodemailer waits 2 minutes by default, but Vercel stops a run after 60 seconds:
// an unreachable server must fail the step while it can still report the error
const CONNECTION_TIMEOUT_MS = 30_000;

export async function SendEmailExecutor(
  environment: ExecutionEnvironment<typeof SendEmailTask>
): Promise<boolean> {
  try {
    const emailCredentials = environment.getInput("Email credentials");
    const toEmail = environment.getInput("To email");
    const subject = environment.getInput("Subject");
    const body = environment.getInput("Body");
    const bodyType = environment.getInput("Body type") || "text";
    const attachments = environment.getInput("Attachments");

    if (!emailCredentials) {
      environment.log.error("Email credentials are required");
      return false;
    }

    if (!toEmail) {
      environment.log.error("To email is required");
      return false;
    }

    // nodemailer's address parser gets very slow on long input and would block
    // the whole server
    if (String(toEmail).length > MAX_TO_LENGTH) {
      environment.log.error(
        `To email is too long (max ${MAX_TO_LENGTH} characters)`
      );
      return false;
    }

    if (!subject) {
      environment.log.error("Subject is required");
      return false;
    }

    if (!body) {
      environment.log.error("Body is required");
      return false;
    }
    let smtpConfig: any;
    try {
      smtpConfig = JSON.parse(emailCredentials);
    } catch (e) {
      environment.log.error(
        "Invalid email credentials format. Expected properly formatted SMTP credentials"
      );
      return false;
    }

    const { host, port, user, pass } = smtpConfig;

    if (!host || !port || !user || !pass) {
      environment.log.error(
        "Email credentials must include: host, port, user, pass"
      );
      return false;
    }

    // The SMTP host comes from the user's credential: in production refuse
    // private/local addresses, and connect to the exact address that was
    // checked (nodemailer would otherwise resolve the name again, which a
    // rebinding DNS server could answer with 127.0.0.1). The original name is
    // kept for TLS SNI and certificate validation.
    let connectHost: string = String(host);
    let tlsServername: string | undefined;
    if (isGuardActive()) {
      const resolved = await resolvePublicHost(String(host));
      if ("error" in resolved) {
        environment.log.error(`SMTP host refused: ${resolved.error}`);
        return false;
      }
      // Prefer IPv4: serverless hosts often cannot reach IPv6 addresses
      connectHost = pickConnectAddress(resolved.addresses).address;
      if (connectHost !== String(host).replace(/^\[|\]$/g, "")) {
        tlsServername = String(host);
      }
    }

    environment.log.info(`Sending email to: ${toEmail}`);
    const transporter = nodemailer.createTransport({
      // No `service`: nodemailer lets a well-known service's settings
      // override `host`, which would bypass the pinned address.
      host: connectHost,
      ...(tlsServername
        ? { servername: tlsServername, tls: { servername: tlsServername } }
        : {}),
      port: parseInt(port),
      // Attachment "path" comes from workflow input: never let it read files
      // from the server's disk (e.g. /etc/passwd, .env)
      disableFileAccess: true,
      // ...nor fetch a URL from the server (internal addresses, cloud metadata)
      disableUrlAccess: true,
      secure: parseInt(port) === 465,
      connectionTimeout: CONNECTION_TIMEOUT_MS,
      auth: {
        user: user,
        pass: pass,
      },
    });

    const mailOptions: any = {
      from: user,
      to: toEmail,
      subject: subject,
    };

    if (bodyType === "html") {
      mailOptions.html = body;
    } else {
      mailOptions.text = body;
    }

    if (attachments) {
      const parsed = parseEmailAttachments(attachments);
      if ("error" in parsed) {
        environment.log.error(parsed.error);
        return false;
      }
      if (parsed.attachments.length > 0) {
        mailOptions.attachments = parsed.attachments;
      }
    }

    const info = await transporter.sendMail(mailOptions);

    environment.setOutput(
      "Status",
      `Email sent successfully. Message ID: ${info.messageId}`
    );

    environment.log.info(
      `Email sent successfully. Message ID: ${info.messageId}`
    );

    return true;
  } catch (e: any) {
    console.log("error while sending email", e);
    environment.log.error(`Failed to send email: ${e.message}`);
    return false;
  }
}
