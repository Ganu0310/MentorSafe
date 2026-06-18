import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { env } from "../../config/env";
import { ApiError } from "../../utils/api-error";

export type StoredFile = { key: string; provider: string };

export interface DocumentStorage {
  upload(file: Express.Multer.File, responderId: string): Promise<StoredFile>;
}

class LocalStorage implements DocumentStorage {
  async upload(file: Express.Multer.File, responderId: string): Promise<StoredFile> {
    const extension = file.originalname.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
    const key = `uploads/${responderId}/${randomUUID()}.${extension}`;
    const targetPath = path.resolve(process.cwd(), key);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, file.buffer);
    return { key, provider: "local" };
  }
}

class DisabledStorage implements DocumentStorage {
  async upload(): Promise<StoredFile> {
    throw new ApiError(503, "Verification document storage is not configured", "STORAGE_NOT_CONFIGURED");
  }
}

class S3Storage implements DocumentStorage {
  private readonly client = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: "auto",
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!
    }
  });

  async upload(file: Express.Multer.File, responderId: string): Promise<StoredFile> {
    const extension = file.originalname.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
    const key = `verification/${responderId}/${randomUUID()}.${extension}`;
    await this.client.send(new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ServerSideEncryption: "AES256"
    }));
    return { key, provider: "s3" };
  }
}

const s3Ready = env.STORAGE_PROVIDER === "s3" && env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY;
export const documentStorage: DocumentStorage = s3Ready ? new S3Storage() : new LocalStorage();
