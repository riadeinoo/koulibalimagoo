declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    KORA_ADMIN?: string;
    KORA_ADMIN_ID?: string;
    KORA_VIDEO_APPROVED?: string;
    BUCKET?: R2Bucket;
  }
}
