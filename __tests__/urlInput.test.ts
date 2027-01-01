import { getUrlError, withHttps } from "@/lib/workflow/urlGuard";

describe("withHttps", () => {
  it.each([
    ["example.com", "https://example.com"],
    ["  example.com/a?b=1 ", "https://example.com/a?b=1"],
    ["example.com:8080/x", "https://example.com:8080/x"],
    ["http://example.com", "http://example.com"],
    ["https://example.com", "https://example.com"],
  ])("opens %s as %s", (input, expected) => {
    expect(withHttps(input)).toBe(expected);
  });

  it.each(["file:///etc/passwd", "data:text/html,hi", "javascript:alert(1)", "not a url"])(
    "still refuses %s",
    async (input) => {
      expect(await getUrlError(withHttps(input))).not.toBeNull();
    }
  );
});
