"use client";
import { uploadFile } from "@/lib/upload";
import { useState, useEffect } from "react";
import { postForm } from "@/lib/api";
import type { Address, Organization } from "@/types/organization";
import { z } from "zod";
import { useRouter } from "next/navigation";

export default function useOrganizationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<string | "">("");
  const [address, setAddress] = useState<Address>({});
  const [registrationCertificate, setRegistrationCertificate] =
    useState<File | null>(null);
  const [professionalLicense, setProfessionalLicense] = useState<File | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Organization | null>(null);

  const AddressSchema = z
    .object({
      city: z.string().optional(),
      state: z.string().optional(),
      street: z.string().optional(),
    })
    .passthrough();

  const FormSchema = z.object({
    name: z.string().min(1, "name is required"),
    type: z.string().min(1, "type is required"),
    phone: z
      .string()
      .min(8, "Phone must be at least 8 digits")
      .regex(
        /^[+0-9\s-]+$/,
        "Phone number can only contain digits, +, -, and spaces"
      ),

    address: AddressSchema,
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const validated = FormSchema.safeParse({ name, type, phone, address });
      if (!validated.success) {
        const first = validated.error.issues?.[0];
        setError(first?.message || "Invalid form data");
        return;
      }

      if (!registrationCertificate || !professionalLicense) {
        setError("Both certificates are required");
        return;
      }



      const registrationKey = await uploadFile("/api/organizations/upload-url", registrationCertificate);
      const licenseKey = await uploadFile("/api/organizations/upload-url", professionalLicense);

      const payload = {
        name,
        phone,
        type,
        address,
        registrationCertificate: registrationKey,
        professionalLicense: licenseKey,
      };

      const created = await postForm<Organization>(
        "/api/organizations",
        payload
      );

      setSuccess(created);
      if (created?.id) {
        localStorage.setItem("orgId", created?.id.toString());
        router.push(`/pages/dashboards/organization`);
      }
      setName("");
      setPhone("");
      setType("");
      setAddress({});
      setRegistrationCertificate(null);
      setProfessionalLicense(null);
      localStorage.removeItem("organizationDraft");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إرسال الطلب");
    } finally {
      setSubmitting(false);
    }
  }

  function saveDraftLocally() {
    const draft = { name, phone, type, address };
    localStorage.setItem("organizationDraft", JSON.stringify(draft));
    alert("تم حفظ المسودة  ✅");
  }

  useEffect(() => {
    const draft = localStorage.getItem("organizationDraft");
    if (draft) {
      const data = JSON.parse(draft);
      setName(data.name || "");
      setPhone(data.phone || "");
      setType(data.type || "");
      setAddress(data.address || {});
    }
  }, []);

  return {
    name,
    phone,
    type,
    address,
    registrationCertificate,
    professionalLicense,
    submitting,
    error,
    success,
    saveDraftLocally,

    setName,
    setPhone,
    setType,
    setAddress,
    setRegistrationCertificate,
    setProfessionalLicense,

    onSubmit,
  };
}
