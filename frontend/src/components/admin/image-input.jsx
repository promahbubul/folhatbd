"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { toast } from "sonner";

// ফাইল বাছাই করলেই আপলোড হয়, শেষে onUploaded(urls) ডাকে
export function ImageInput({ id, kind, max = 1, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const upload = async (e) => {
    const files = [...e.target.files].slice(0, max);
    e.target.value = "";
    setUploading(true);
    const urls = [];
    try {
      for (const file of files) {
        const body = new FormData();
        body.append("image", file);
        urls.push((await api.post("/admin/uploads", body, { params: { kind } })).url);
      }
    } catch (err) {
      toast.error(err.message);
    }
    if (urls.length) onUploaded(urls);
    setUploading(false);
  };
  return (
    <>
      <Input id={id} type="file" accept="image/*" multiple={max > 1} disabled={uploading || max < 1} onChange={upload} />
      {uploading && <p className="flex items-center gap-2 text-sm"><Spinner /> Uploading</p>}
    </>
  );
}
