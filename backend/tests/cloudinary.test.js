import assert from "node:assert/strict";
import { test } from "node:test";
import { v2 as cloudinary } from "cloudinary";
import Document from "../models/Document.js";
import { upload } from "../middleware/upload.js";
import {
  configureCloudinary,
  createCloudinaryDownloadUrl,
  deleteCloudinaryAsset,
  uploadBufferToCloudinary
} from "../config/cloudinary.js";

const cloudinaryEnvironment = {
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-key",
  CLOUDINARY_API_SECRET: "test-secret"
};

function withCloudinaryEnvironment(callback) {
  const previous = Object.fromEntries(
    Object.keys(cloudinaryEnvironment).map(key => [key, process.env[key]])
  );
  Object.assign(process.env, cloudinaryEnvironment);

  return Promise.resolve()
    .then(callback)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

test("Cloudinary configuration requires all credentials", () => {
  const previous = process.env.CLOUDINARY_API_SECRET;
  delete process.env.CLOUDINARY_API_SECRET;

  try {
    assert.throws(configureCloudinary, /CLOUDINARY_API_SECRET/);
  } finally {
    if (previous !== undefined) process.env.CLOUDINARY_API_SECRET = previous;
  }
});

test("document uploads use Cloudinary authenticated raw storage", async () => {
  const originalUploadStream = cloudinary.uploader.upload_stream;
  let uploadOptions;
  const buffer = Buffer.from("legal document");

  cloudinary.uploader.upload_stream = (options, callback) => {
    uploadOptions = options;
    return {
      end(receivedBuffer) {
        assert.deepEqual(receivedBuffer, buffer);
        callback(null, {
          secure_url: "https://res.cloudinary.com/test-cloud/raw/authenticated/document.txt",
          public_id: "legalease/document.txt",
          format: "txt"
        });
      }
    };
  };

  try {
    await withCloudinaryEnvironment(async () => {
      const asset = await uploadBufferToCloudinary(buffer, "evidence.txt");
      assert.equal(asset.secureUrl, "https://res.cloudinary.com/test-cloud/raw/authenticated/document.txt");
      assert.equal(asset.publicId, "legalease/document.txt");
      assert.equal(asset.format, "txt");
    });
    assert.equal(uploadOptions.resource_type, "raw");
    assert.equal(uploadOptions.type, "authenticated");
    assert.equal(uploadOptions.overwrite, false);
    assert.match(uploadOptions.public_id, /^legalease\/[0-9a-f-]+\.txt$/);
  } finally {
    cloudinary.uploader.upload_stream = originalUploadStream;
  }
});

test("document download URLs are short-lived authenticated Cloudinary URLs", async () => {
  const originalPrivateDownloadUrl = cloudinary.utils.private_download_url;
  let receivedOptions;
  cloudinary.utils.private_download_url = (_publicId, _format, options) => {
    receivedOptions = options;
    return "https://api.cloudinary.com/signed-download";
  };

  try {
    await withCloudinaryEnvironment(async () => {
      assert.equal(createCloudinaryDownloadUrl("legalease/evidence.pdf", "pdf"), "https://api.cloudinary.com/signed-download");
    });
    assert.equal(receivedOptions.resource_type, "raw");
    assert.equal(receivedOptions.type, "authenticated");
    assert.equal(receivedOptions.attachment, true);
    assert.ok(receivedOptions.expires_at <= Math.floor(Date.now() / 1000) + 60);
    assert.ok(receivedOptions.expires_at >= Math.floor(Date.now() / 1000));
  } finally {
    cloudinary.utils.private_download_url = originalPrivateDownloadUrl;
  }
});

test("document cleanup deletes authenticated raw assets", async () => {
  const originalDestroy = cloudinary.uploader.destroy;
  let receivedOptions;
  cloudinary.uploader.destroy = async (_publicId, options) => {
    receivedOptions = options;
    return { result: "ok" };
  };

  try {
    await withCloudinaryEnvironment(() => deleteCloudinaryAsset("legalease/evidence.pdf"));
    assert.equal(receivedOptions.resource_type, "raw");
    assert.equal(receivedOptions.type, "authenticated");
  } finally {
    cloudinary.uploader.destroy = originalDestroy;
  }
});

test("uploads use memory storage and documents persist Cloudinary fields", () => {
  assert.equal(upload.storage.constructor.name, "MemoryStorage");
  assert.ok(Document.schema.path("secureUrl"));
  assert.ok(Document.schema.path("cloudinaryPublicId"));
  assert.ok(Document.schema.path("cloudinaryFormat"));
  assert.equal(Document.schema.path("path"), undefined);
});
