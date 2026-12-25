import { CodeLines } from "@/components/docs/code-tokens";
import { highlightLines } from "@/components/docs/highlight";
import { InstallTabs } from "@/components/docs/install-tabs";

const COMMANDS = {
  npm: "npm install",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

/** The install command for the reader's package manager, highlighted on the server. */
export function InstallCommand() {
  return (
    <InstallTabs
      commands={Object.entries(COMMANDS).map(([manager, verb]) => {
        const command = `${verb} @niano/gridly @niano/gridly-themes`;
        return {
          manager,
          command,
          code: <CodeLines lines={highlightLines(command, "Terminal")} />,
        };
      })}
    />
  );
}
