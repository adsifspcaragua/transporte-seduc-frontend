"use client";

import axios from "axios";
import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/buttons";
import { PageHeader } from "@/components/ui/layout/PageHeader";
import { Modal } from "@/components/modal";
import { UserFormModal } from "@/components/ui/users/UserFormModal";
import { UsersPageSkeleton } from "@/components/ui/users/UsersSkeleton";
import { UsersTable } from "@/components/ui/users/UsersTable";
import { useAuthStore } from "@/contexts/auth-store";
import { useAuthz } from "@/hooks/use-authz";
import { useCachedQuery } from "@/hooks/use-cached-query";
import { authService } from "@/services/api/modules/auth";
import { userService } from "@/services/api/modules/user";
import { usersQuery } from "@/services/api/page-queries";
import { getQuerySessionVersion } from "@/services/api/query-cache";
import type {
  SystemUser,
  UserFormErrors,
  UserFormValues,
  UserPayload,
} from "@/types/user";

type ApiError = { message?: string; errors?: Record<string, string[]> };

function errorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError<ApiError>(error)) return fallback;
  return (
    Object.values(error.response?.data?.errors ?? {})[0]?.[0] ??
    error.response?.data?.message ??
    fallback
  );
}

export function UsersWorkspace() {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const setCurrentUser = useAuthStore((state) => state.setUser);
  const { can } = useAuthz();
  const canWrite = can("users.write");
  const canDelete = can("users.delete");
  const result = useCachedQuery(usersQuery);
  const users = result.data ?? [];
  const loading = result.isLoading;
  const loadUsers = result.refresh;
  const [actionError, setLoadError] = useState("");
  const loadError = result.error
    ? errorMessage(result.error, "Não foi possível carregar os usuários.")
    : actionError;
  const [successMessage, setSuccessMessage] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SystemUser | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<UserFormErrors>({});
  const [loadingUserId, setLoadingUserId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<SystemUser | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const showPageSkeleton = loading;

  function openForm(user: SystemUser | null) {
    setEditing(user);
    setFormError("");
    setFieldErrors({});
    setFormOpen(true);
  }

  function closeForm() {
    if (formLoading) return;
    setFormOpen(false);
    setEditing(null);
  }

  async function save(payload: UserPayload) {
    const sessionVersion = getQuerySessionVersion();
    try {
      setFormLoading(true);
      setFormError("");
      setFieldErrors({});
      if (editing) {
        await userService.update(editing.id, payload);
      } else {
        await userService.create(payload);
      }
      if (sessionVersion !== getQuerySessionVersion()) return;
      setSuccessMessage(
        editing
          ? "Usuário atualizado com sucesso."
          : "Usuário cadastrado com sucesso.",
      );
      setFormOpen(false);
      const editedCurrentUser = editing?.id === currentUserId;
      setEditing(null);

      if (editedCurrentUser) {
        const currentUser = await authService.me();
        if (sessionVersion !== getQuerySessionVersion()) return;
        setCurrentUser(currentUser);
        if (!currentUser.permissions.includes("users.view")) return;
      }

      await loadUsers();
    } catch (error) {
      const apiErrors = axios.isAxiosError<ApiError>(error)
        ? error.response?.data?.errors
        : undefined;
      const nextErrors: UserFormErrors = {};
      for (const [field, messages] of Object.entries(apiErrors ?? {})) {
        if (messages[0]) {
          nextErrors[field as keyof UserFormValues] = messages[0];
        }
      }
      setFieldErrors(nextErrors);
      setFormError(
        Object.keys(nextErrors).length > 0
          ? "Revise os campos destacados."
          : errorMessage(error, "Não foi possível salvar o usuário."),
      );
    } finally {
      setFormLoading(false);
    }
  }

  async function toggleStatus(user: SystemUser) {
    const sessionVersion = getQuerySessionVersion();
    if (user.id === currentUserId || loadingUserId !== null) return;
    try {
      setLoadingUserId(user.id);
      setLoadError("");
      const updated = user.ativo
        ? await userService.inactivate(user.id)
        : await userService.activate(user.id);
      if (sessionVersion !== getQuerySessionVersion()) return;
      usersQuery.updateData(sessionVersion, (current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      await loadUsers();
      setSuccessMessage(
        `Usuário ${user.ativo ? "inativado" : "ativado"} com sucesso.`,
      );
    } catch (error) {
      setLoadError(errorMessage(error, "Não foi possível alterar a situação."));
    } finally {
      setLoadingUserId(null);
    }
  }

  async function remove() {
    const sessionVersion = getQuerySessionVersion();
    if (!deleting || deleting.id === currentUserId || loadingUserId !== null)
      return;
    try {
      setLoadingUserId(deleting.id);
      setDeleteError("");
      await userService.remove(deleting.id);
      if (sessionVersion !== getQuerySessionVersion()) return;
      usersQuery.updateData(sessionVersion, (current) =>
        current.filter((user) => user.id !== deleting.id),
      );
      await loadUsers();
      setSuccessMessage("Usuário excluído com sucesso.");
      setDeleting(null);
    } catch (error) {
      setDeleteError(
        errorMessage(error, "Não foi possível excluir o usuário."),
      );
    } finally {
      setLoadingUserId(null);
    }
  }

  if (showPageSkeleton) {
    return <UsersPageSkeleton />;
  }

  return (
    <section className="space-y-5">
      <PageHeader
        title="Usuários"
        description="Gerencie contas administrativas e os cargos atribuídos a cada usuário."
        actions={
          canWrite && (
            <Button
              className="h-10 px-4 text-sm"
              fullWidth={false}
              leftIcon={<Plus aria-hidden="true" />}
              onClick={() => openForm(null)}
              variant="primary"
            >
              Novo usuário
            </Button>
          )
        }
      />

      {successMessage && (
        <output className="block rounded-lg border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {successMessage}
        </output>
      )}
      <UsersTable
        canDelete={canDelete}
        canWrite={canWrite}
        currentUserId={currentUserId}
        data={users}
        errorMessage={loadError}
        loading={loading}
        loadingUserId={loadingUserId}
        onDelete={(user) => {
          setDeleteError("");
          setDeleting(user);
        }}
        onEdit={(user) => openForm(user)}
        onRetry={() => void loadUsers()}
        onToggleStatus={(user) => void toggleStatus(user)}
      />

      <UserFormModal
        error={formError}
        fieldErrors={fieldErrors}
        loading={formLoading}
        onClearError={(field) => {
          setFieldErrors((current) => ({ ...current, [field]: undefined }));
          setFormError("");
        }}
        onClose={closeForm}
        onSubmit={(payload) => void save(payload)}
        open={formOpen}
        user={editing}
      />

      <Modal
        onClose={() => !loadingUserId && setDeleting(null)}
        onSave={() => void remove()}
        open={Boolean(deleting)}
        saveLabel="Excluir usuário"
        saveLoading={loadingUserId === deleting?.id}
        saveVariant="danger"
        title="Excluir usuário"
      >
        <p className="text-sm text-content-secondary">
          Confirma a exclusão de <strong>{deleting?.name}</strong>? Esta ação
          não pode ser desfeita.
        </p>
        {deleteError && (
          <p
            className="mt-4 rounded-lg border border-danger-600/20 bg-danger-600/10 px-4 py-3 text-sm font-medium text-danger-600"
            role="alert"
          >
            {deleteError}
          </p>
        )}
      </Modal>
    </section>
  );
}
