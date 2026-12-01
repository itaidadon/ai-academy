"use client";
import * as React from "react";
import { startAccount } from "@/lib/account";

/** Starts sign-in and progress sync once per visit. Renders nothing. Does nothing if sign-in isn't set up. */
export function AccountBoot() {
  React.useEffect(() => startAccount(), []);
  return null;
}
