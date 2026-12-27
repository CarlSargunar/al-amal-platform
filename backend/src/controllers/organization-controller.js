import { createOrganization } from "../services/organization-service.js";
import {
  generatePresignedUrl,
  getSignedUrlForFile,
} from "../services/s3-service.js";
import { isOwnStorageKey } from "../utils/storage-key.js";
import { z } from "zod";
import {
  getOrganizationById,
  getOrganizationByUserId,
} from "../services/organization-service.js";

export const getUploadUrl = async (req, res) => {
  try {
    const { filename, contentType } = req.body;

    if (!filename)
      return res.status(400).json({ message: "Filename required" });

    const { url, key } = await generatePresignedUrl(
      req.user.id,
      filename,
      contentType
    );
    res.json({ url, key });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to generate upload URL" });
  }
};

export const getOrgByIdHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const org = await getOrganizationById(id);
    if (!org)
      return res.status(404).json({ message: "Organization not found" });
    res.json(org);
  } catch (err) {
    console.error("getOrgByIdHandler error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createOrgHandler = async (req, res, next) => {
  try {
    const ownKey = z
      .string()
      .refine((key) => isOwnStorageKey(key, "organizations", req.user.id), {
        message: "Invalid file key",
      });

    const AddressSchema = z.preprocess((val) => {
      if (typeof val === "string") {
        try {
          return JSON.parse(val);
        } catch {
          throw new Error("Invalid JSON for address");
        }
      }
      return val;
    }, z.object({}).passthrough());

    const OrganizationCreateSchema = z.object({
      name: z.string({ required_error: "name is required" }).min(1),
      type: z.string({ required_error: "type is required" }),
      phone: z
        .string()
        .min(8, "Phone must be at least 8 digits")
        .regex(
          /^[+0-9\s-]+$/,
          "Phone number can only contain digits, +, -, and spaces"
        ),
      address: AddressSchema,
      registrationCertificate: ownKey.optional(),
      professionalLicense: ownKey.optional(),
    });

    const parsed = OrganizationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.format(),
      });
    }

    const {
      name,
      type,
      phone,
      address,
      registrationCertificate,
      professionalLicense,
    } = parsed.data;

    const org = await createOrganization({
      name,
      type,
      phone,
      user_id: req.user.id,
      address,
      registrationCertificate,
      professionalLicense,
    });

    res.status(201).json(org);
  } catch (err) {
    next(err);
  }
};

export const getOrgByUserHandler = async (req, res) => {
  try {
    const { userId } = req.params;
    const org = await getOrganizationByUserId(userId);

    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    res.status(200).json(org);
  } catch (error) {
    console.error("Error fetching organization by user ID:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrgDocumentsHandler = async (req, res) => {
  try {
    const orgId = req.params.id;
    const org = await getOrganizationById(orgId);

    if (!org) {
      return res.status(404).json({ message: "Organization Not Found" });
    }

    const registrationUrl = org.registrationCertificate
      ? await getSignedUrlForFile(org.registrationCertificate)
      : null;

    const licenseUrl = org.professionalLicense
      ? await getSignedUrlForFile(org.professionalLicense)
      : null;

    res.json({ registrationUrl, licenseUrl });
  } catch (err) {
    console.error("❌ Error while fetching org documents:", err);
    res.status(500).json({ message: "Error while fetching org documents" });
  }
};
