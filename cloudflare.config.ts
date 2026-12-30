import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "secondschoolclasses",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-29",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      NEXT_PUBLIC_SITE_URL: bindings.text("https://secondschoolclasses.maygam.workers.dev"),
      AWS_ENDPOINT_URL_S3: bindings.text("https://br-summer-lab-biilnn97.storage.c-5.ap-southeast-1.aws.neon.tech"),
      AWS_REGION: bindings.text("ap-southeast-1"),
      STORAGE_BUCKET: bindings.text("uploads"),
      MAYGAM_REQUEST_TIMEOUT_MS: bindings.text("45000"),
      DATABASE_URL: bindings.secret(),
      DATABASE_SSL: bindings.secret(),
      AWS_ACCESS_KEY_ID: bindings.secret(),
      AWS_SECRET_ACCESS_KEY: bindings.secret(),
      MAYGAM_API_BASE_URL: bindings.secret(),
      MAYGAM_API_KEY: bindings.secret(),
    },
  }),
});
