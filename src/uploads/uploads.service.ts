import { BadGatewayException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "node:crypto";

interface ImageKitUploadResponse {
  fileId?: string;
  filePath?: string;
  url?: string;
}

@Injectable()
export class UploadsService {
  constructor(private readonly configService: ConfigService) {}

  async uploadImage(file: { originalname: string; mimetype: string; buffer: Buffer }) {
    const privateKey = this.configService.get<string>("IMAGEKIT_PRIVATE_KEY");
    const urlEndpoint = this.configService.get<string>("IMAGEKIT_URL_ENDPOINT");

    if (!privateKey || !urlEndpoint) {
      throw new InternalServerErrorException("Storage is not configured");
    }

    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
    const fileName = `${Date.now()}-${randomUUID()}-${safeName}`;

    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }), safeName);
    form.append("fileName", fileName);
    form.append("folder", "/posts");

    const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${privateKey}:`).toString("base64")}`,
      },
      body: form,
    }).catch(() => null);

    if (!response || !response.ok) {
      throw new BadGatewayException("Storage upload failed");
    }

    const data = (await response.json()) as ImageKitUploadResponse;
    const endpoint = urlEndpoint.replace(/\/$/, "");

    if (!data.filePath && !data.url) {
      throw new BadGatewayException("Storage upload failed");
    }

    return {
      url: data.filePath ? `${endpoint}${data.filePath}` : data.url,
      name: file.originalname,
      id: data.fileId,
    };
  }
}
