import { BadGatewayException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash, randomUUID } from "node:crypto";

interface B2UploadedFile {
  fileId: string;
  fileName: string;
}

@Injectable()
export class UploadsService {
  constructor(private readonly configService: ConfigService) {}

  async uploadImage(file: { originalname: string; mimetype: string; buffer: Buffer }) {
    const keyId = this.configService.get<string>("B2_KEY_ID");
    const applicationKey = this.configService.get<string>("B2_APPLICATION_KEY");
    const bucketId = this.configService.get<string>("B2_BUCKET_ID");
    const bucketName = this.configService.get<string>("B2_BUCKET_NAME");

    if (!keyId || !applicationKey || !bucketId || !bucketName) {
      throw new InternalServerErrorException("Storage is not configured");
    }

    const authorized = await this.callJson<{
      apiInfo: { storageApi: { apiUrl: string; downloadUrl: string } };
      authorizationToken: string;
    }>("https://api.backblazeb2.com/b2api/v3/b2_authorize_account", {
      method: "GET",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${applicationKey}`).toString("base64")}`,
      },
    });

    const { apiUrl, downloadUrl } = authorized.apiInfo.storageApi;

    const uploadTarget = await this.callJson<{
      uploadUrl: string;
      authorizationToken: string;
    }>(`${apiUrl}/b2api/v3/b2_get_upload_url`, {
      method: "POST",
      headers: {
        Authorization: authorized.authorizationToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ bucketId }),
    });

    const fileName = this.buildFileName(file.originalname);
    const sha1 = createHash("sha1").update(file.buffer).digest("hex");

    const uploaded = await this.callJson<B2UploadedFile>(uploadTarget.uploadUrl, {
      method: "POST",
      headers: {
        Authorization: uploadTarget.authorizationToken,
        "X-Bz-File-Name": encodeURIComponent(fileName),
        "Content-Type": file.mimetype,
        "Content-Length": String(file.buffer.length),
        "X-Bz-Content-Sha1": sha1,
      },
      body: new Uint8Array(file.buffer),
    });

    return {
      url: `${downloadUrl}/file/${bucketName}/${fileName.split("/").map(encodeURIComponent).join("/")}`,
      name: file.originalname,
      id: uploaded.fileId,
    };
  }

  private buildFileName(originalName: string) {
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
    return `posts/${Date.now()}-${randomUUID()}-${safeName}`;
  }

  private async callJson<T>(url: string, init: RequestInit): Promise<T> {
    const response = await fetch(url, init).catch(() => null);

    if (!response || !response.ok) {
      throw new BadGatewayException("Storage upload failed");
    }

    return (await response.json()) as T;
  }
}
