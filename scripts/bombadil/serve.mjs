import { startStaticServer } from "@scripts/browser/browser_test_harness.js";
const server = await startStaticServer(process.cwd());
process.stdout.write(server.url + "\n");
let closing = false;
const shutdown = async () => {
    if (closing)
        return;
    closing = true;
    await server.close();
    process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
