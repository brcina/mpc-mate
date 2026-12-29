import { test } from "node:test";
import { execFileSync, spawnSync } from "node:child_process";

const lua = spawnSync("lua5.4", ["-v"]).status === 0;

test(
  "038: the script of the end-to-end test, against a made-up MPC",
  { skip: !lua && "lua5.4 is not installed" },
  () => {
    execFileSync("lua5.4", ["test/lua/mpce2e_test.lua"], { cwd: new URL("..", import.meta.url), stdio: "pipe" });
  },
);
