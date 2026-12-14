"use client";
import React, { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ParamProps } from "@/types/appNode";
import { ParamHelper, ParamLabel, paramFieldClass } from "./ParamLabel";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { GetCredentialsForUser } from "@/actions/credentials/getCredentialsForUser";
import { Mail, Key, Settings, ShieldCheck } from "lucide-react";
import { CredentialType, CredentialTypeValue } from "@/schema/credential";

export default function CredentialsParam({
  param,
  value,
  updateNodeParamValue,
  disabled,
}: ParamProps) {
  const id = useId();

  const query = useQuery({
    queryKey: ["credentials-for-user"],
    queryFn: () => GetCredentialsForUser(),
    refetchInterval: 10000,
  });
  const getCredentialIcon = (type: CredentialTypeValue) => {
    switch (type) {
      case CredentialType.SMTP_EMAIL:
        return (
          <Mail className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
        );
      case CredentialType.API_KEY:
        return (
          <Key className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
        );
      case CredentialType.CUSTOM:
        return (
          <Settings
            className="h-4 w-4 text-muted-foreground"
            strokeWidth={1.5}
          />
        );
      default:
        return (
          <ShieldCheck
            className="h-4 w-4 text-muted-foreground"
            strokeWidth={1.5}
          />
        );
    }
  };
  const getCredentialTypeLabel = (type: CredentialTypeValue) => {
    switch (type) {
      case CredentialType.SMTP_EMAIL:
        return "Gmail";
      case CredentialType.API_KEY:
        return "API Key";
      case CredentialType.CUSTOM:
        return "Custom";
      default:
        return "Unknown";
    }
  };
  return (
    <div className="flex w-full flex-col gap-1.5">
      <ParamLabel param={param} htmlFor={id} />
      <Select
        defaultValue={value}
        onValueChange={(value) => updateNodeParamValue(value)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className={cn(paramFieldClass, "w-full")}>
          <SelectValue placeholder="Select an option" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Credentials</SelectLabel>
            {query.data?.length === 0 && (
              <p className="px-2 py-1.5 text-xs text-muted-foreground">
                No credentials yet ·{" "}
                <a
                  href="/credentials"
                  target="_blank"
                  rel="noreferrer"
                  className="text-foreground underline underline-offset-2"
                >
                  Add one on the Credentials page
                </a>
              </p>
            )}
            {query.data?.map((credential) => {
              return (
                <SelectItem key={credential.id} value={credential.id}>
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      {getCredentialIcon(
                        credential.type as CredentialTypeValue
                      )}
                      <span>{credential.name}</span>
                    </div>
                    <span className="ml-2 rounded-md bg-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      {getCredentialTypeLabel(
                        credential.type as CredentialTypeValue
                      )}
                    </span>
                  </div>
                </SelectItem>
              );
            })}
          </SelectGroup>
        </SelectContent>
      </Select>
      <ParamHelper text={param.helperText} />
    </div>
  );
}
