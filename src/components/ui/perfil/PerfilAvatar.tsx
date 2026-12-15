"use client";

import { Camera, UserRound } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/buttons";
import { Input } from "@/components/form/inputs";
import { PerfilModal } from "@/components/ui/perfil/PerfilModal";
import {
  getProfileError,
  saveProfile,
} from "@/components/ui/perfil/perfilPresentation";
import { profileService } from "@/services/api/modules/profile";
import type { AuthUser } from "@/types/auth";
import { cn } from "@/utils/cn";

export function PerfilAvatar({
  version,
  className,
  fallback,
}: {
  version?: string | null;
  className?: string;
  fallback: ReactNode;
}) {
  const [photo, setPhoto] = useState<{ version: string; url: string }>();

  useEffect(() => {
    if (!version) return;
    const controller = new AbortController();
    let url: string | undefined;
    profileService
      .avatar(version, controller.signal)
      .then((file) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(file);
        setPhoto({ version, url });
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [version]);

  const image = photo?.version === version ? photo?.url : undefined;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full",
        className,
      )}
    >
      {image ? (
        <Image src={image} alt="" fill unoptimized className="object-cover" />
      ) : (
        fallback
      )}
    </span>
  );
}

export function PerfilFotoModal({
  user,
  initials,
  onClose,
  onSuccess,
}: {
  user: AuthUser;
  initials: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [remove, setRemove] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function select(next?: File) {
    if (
      next &&
      (!["image/jpeg", "image/png"].includes(next.type) ||
        next.size > 1024 * 1024)
    ) {
      setError("Selecione uma imagem JPG ou PNG de até 1 MB.");
      return;
    }
    setError("");
    setRemove(false);
    setFile(next);
  }

  async function save() {
    if (saving || (!file && !remove)) return;
    setSaving(true);
    setError("");
    try {
      const updated = await saveProfile(() =>
        file
          ? profileService.uploadAvatar(file)
          : profileService.removeAvatar(),
      );
      if (updated)
        onSuccess(remove ? "Foto removida." : "Foto atualizada com sucesso.");
    } catch (failure) {
      const result = getProfileError(
        failure,
        "Não foi possível atualizar a foto. Tente novamente.",
      );
      setError(result.fields.avatar ?? result.message);
    } finally {
      setSaving(false);
    }
  }

  const fallback = initials || <UserRound className="size-7" />;
  return (
    <PerfilModal
      title="Alterar foto"
      description="Escolha uma foto e confira a pré-visualização antes de salvar."
      icon={<Camera />}
      dirty={Boolean(file || remove)}
      onClose={onClose}
      onSave={() => void save()}
      saveDisabled={!file && !remove}
      saveLoading={saving}
    >
      <div className="space-y-5">
        {preview && !remove ? (
          <Image
            src={preview}
            width={104}
            height={104}
            unoptimized
            alt="Pré-visualização da nova foto"
            className="mx-auto size-26 rounded-full object-cover"
          />
        ) : (
          <PerfilAvatar
            version={remove ? null : user.avatar_version}
            fallback={fallback}
            className="mx-auto size-26 bg-brand-050 text-2xl font-semibold text-brand-700"
          />
        )}
        <div className="min-w-0">
          <label
            htmlFor="perfil-foto"
            className="mb-2 block text-sm font-medium text-content-primary"
          >
            Arquivo de imagem
          </label>
          <Input
            id="perfil-foto"
            data-modal-autofocus
            type="file"
            accept="image/jpeg,image/png"
            disabled={saving}
            error={error}
            hint="JPG ou PNG. Tamanho máximo de 1 MB."
            className="h-auto px-3 py-2 file:mr-3 file:cursor-pointer file:border-0 file:bg-transparent file:font-semibold file:text-brand-700"
            onChange={(event) => {
              select(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {file && (
            <p className="mt-2 break-all text-sm text-content-secondary">
              {file.name}
            </p>
          )}
        </div>
        {user.avatar_version && !remove && (
          <Button
            fullWidth={false}
            variant="secondary"
            disabled={saving}
            onClick={() => {
              setFile(undefined);
              setRemove(true);
              setError("");
            }}
          >
            Restaurar avatar padrão
          </Button>
        )}
        {remove && (
          <output className="block text-sm text-content-secondary">
            Salve para voltar a exibir as iniciais do seu nome.
          </output>
        )}
      </div>
    </PerfilModal>
  );
}
