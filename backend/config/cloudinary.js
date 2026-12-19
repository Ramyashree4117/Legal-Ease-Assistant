import { randomUUID } from "node:crypto";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";

export function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const missing = [
    ["CLOUDINARY_CLOUD_NAME", cloudName],
    ["CLOUDINARY_API_KEY", apiKey],
    ["CLOUDINARY_API_SECRET", apiSecret]
  ].filter(([, value]) => !value?.trim()).map(([name]) => name);

  if (missing.length) {
    throw new Error(`Missing Cloudinary configuration: ${missing.join(", ")}`);
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  });
}

export function uploadBufferToCloudinary(buffer, originalName) {
  configureCloudinary();

  const extension = path.extname(originalName).toLowerCase();
  if (!extension) throw new Error("Uploaded file must have an extension");

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      resource_type: "raw",
      type: "authenticated",
      public_id: `legalease/${randomUUID()}${extension}`,
      overwrite: false,
      unique_filename: false,
      filename_override: originalName
    }, (error, result) => {
      if (error) return reject(error);
      if (!result?.secure_url || !result.public_id || !result.format) {
        return reject(new Error("Cloudinary returned incomplete upload metadata"));
      }

      resolve({
        secureUrl: result.secure_url,
        publicId: result.public_id,
        format: result.format
      });
    });

    stream.end(buffer);
  });
}

export function createCloudinaryDownloadUrl(publicId, format) {
  configureCloudinary();

  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: "raw",
    type: "authenticated",
    attachment: true,
    expires_at: Math.floor(Date.now() / 1000) + 60
  });
}

export async function deleteCloudinaryAsset(publicId) {
  configureCloudinary();

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "raw",
    type: "authenticated"
  });

  if (!["ok", "not found"].includes(result?.result)) {
    throw new Error("Cloudinary did not confirm asset deletion");
  }
}
