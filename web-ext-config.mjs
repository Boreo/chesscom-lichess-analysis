export default {
  ignoreFiles: ["AGENTS.md", "README.md", "web-ext-config.mjs", "dist", "extension/icons/icon.svg"],
  artifactsDir: "dist",
  build: { filename: "chesscom-lichess-analysis-{version}.zip", overwriteDest: true },
};
