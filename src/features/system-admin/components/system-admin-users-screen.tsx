"use client";

import { useState } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Menu,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconDotsVertical, IconKey, IconSearch, IconUserPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DataTable, type DataTableColumn } from "mantine-datatable";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@/components/ui";
import {
  createSystemAdminUser,
  getSystemAdminUsers,
  resetSystemAdminUserPassword,
  setSystemAdminCustomerBirthDate,
  type SystemAdminUser,
  type SystemAdminUserCreateInput,
  type SystemAdminUserRole,
  type SystemAdminUserStatus,
  type SystemAdminUserUpdateInput,
  updateSystemAdminUser,
  updateSystemAdminUserStatus,
} from "@/features/system-admin/data/system-admin-directory";
import { StatusActionDialog } from "@/features/system-admin/components/status-action-dialog";
import { SystemAdminUserDialog } from "@/features/system-admin/components/system-admin-user-dialog";
import { ResetPasswordDialog } from "@/features/system-admin/components/reset-password-dialog";
import {
  accountAccentColor,
  formatPreferenceDate,
  useAccountPreferences,
} from "@/features/system-admin/components/account-preferences-context";
import { uiColors } from "@/theme";

const pageSizes = [10, 20, 50, 100];
const statusTones = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  CLOSED: "error",
} as const;

type UserStatusAction = {
  user: SystemAdminUser;
  target: "ACTIVE" | "SUSPENDED";
};

export function SystemAdminUsersScreen() {
  const t = useTranslations("SystemAdmin.users");
  const preferences = useAccountPreferences();
  const accentColor = accountAccentColor(preferences.themeColor);
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [debouncedQuery] = useDebouncedValue(query, 350);
  const [role, setRole] = useState<SystemAdminUserRole | "all">("all");
  const [status, setStatus] = useState<SystemAdminUserStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(preferences.tablePageSize);
  const [editor, setEditor] = useState<"create" | SystemAdminUser | null>(null);
  const [statusAction, setStatusAction] = useState<UserStatusAction | null>(null);
  const [passwordUser, setPasswordUser] = useState<SystemAdminUser | null>(null);
  const usersQuery = useQuery({
    queryKey: ["system-admin-users", page, pageSize, debouncedQuery, role, status],
    queryFn: ({ signal }) => getSystemAdminUsers({
      page: page - 1,
      size: pageSize,
      query: debouncedQuery.trim() || undefined,
      role: role === "all" ? undefined : role,
      status: status === "all" ? undefined : status,
    }, signal),
    placeholderData: (previous) => previous,
    retry: false,
  });
  const statusMutation = useMutation({
    mutationFn: ({ user, target }: UserStatusAction) =>
      updateSystemAdminUserStatus(user.id, target),
    onSuccess: (_updated, action) => {
      setStatusAction(null);
      notifications.show({
        color: "teal",
        message: action.target === "SUSPENDED"
          ? t("actions.suspendedSuccess", { name: action.user.name })
          : t("actions.reactivatedSuccess", { name: action.user.name }),
      });
    },
    onError: () => notifications.show({ color: "red", message: t("actions.error") }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["system-admin-users"] }),
  });
  const saveMutation = useMutation({
    mutationFn: async ({ input, birthDate }: {
      input: SystemAdminUserCreateInput | SystemAdminUserUpdateInput;
      birthDate: string | null;
    }) => {
      if (editor === "create") return createSystemAdminUser(input as SystemAdminUserCreateInput);
      const user = await updateSystemAdminUser(editor!.id, input as SystemAdminUserUpdateInput);
      if (birthDate) await setSystemAdminCustomerBirthDate(editor!.id, birthDate);
      return user;
    },
    onSuccess: (user) => {
      setEditor(null);
      notifications.show({
        color: "teal",
        message: editor === "create"
          ? t("actions.created", { name: user.name })
          : t("actions.updated", { name: user.name }),
      });
    },
    onError: () => notifications.show({ color: "red", message: t("actions.saveError") }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["system-admin-users"] }),
  });
  const resetPasswordMutation = useMutation({
    mutationFn: ({ user, newPassword }: { user: SystemAdminUser; newPassword: string }) =>
      resetSystemAdminUserPassword(user.id, newPassword),
    onSuccess: (_result, { user }) => {
      setPasswordUser(null);
      notifications.show({
        color: "teal",
        message: t("actions.passwordReset", { name: user.name }),
      });
    },
    onError: () => notifications.show({
      color: "red",
      message: t("actions.passwordResetError"),
    }),
  });
  const columns: DataTableColumn<SystemAdminUser>[] = [
    {
      accessor: "name",
      title: t("table.user"),
      width: 250,
      render: (user) => (
        <Stack gap={1}>
          <Text fw={750} size="sm">
            {user.name}
          </Text>
          <Text size="xs" c={uiColors.textSecondary}>
            @{user.userid}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "contact",
      title: t("table.contact"),
      width: 250,
      render: (user) => (
        <Stack gap={1}>
          <Text size="sm">{user.email ?? "-"}</Text>
          <Text size="xs" c={uiColors.textSecondary}>
            {user.phone ?? "-"}
          </Text>
        </Stack>
      ),
    },
    { accessor: "role", title: t("table.role"), width: 120 },
    {
      accessor: "status",
      title: t("table.status"),
      width: 130,
      render: (user) => (
        <StatusBadge tone={statusTones[user.status]}>
          {t(`statuses.${user.status}`)}
        </StatusBadge>
      ),
    },
    {
      accessor: "restaurantId",
      title: t("table.restaurant"),
      width: 220,
      render: (user) => user.restaurantName ?? "-",
    },
    {
      accessor: "birthDate",
      title: t("table.birthDate"),
      width: 130,
      render: (user) =>
        user.birthDate ? formatPreferenceDate(new Date(user.birthDate), preferences) : "-",
    },
    {
      accessor: "createdAt",
      title: t("table.created"),
      width: 150,
      render: (user) =>
        formatPreferenceDate(new Date(user.createdAt), preferences),
    },
    {
      accessor: "actions",
      title: t("table.actions"),
      width: 80,
      textAlign: "right",
      render: (user) => {
        if (user.role === "ADMIN" || user.status === "CLOSED") return "-";
        const target = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
        return (
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color={uiColors.brandPrimary}
                aria-label={t("actions.openMenu", { name: user.name })}
              >
                <IconDotsVertical size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item onClick={() => setEditor(user)}>
                {t("actions.edit")}
              </Menu.Item>
              <Menu.Item leftSection={<IconKey size={16} />} onClick={() => setPasswordUser(user)}>
                {t("actions.resetPassword")}
              </Menu.Item>
              <Menu.Item
                color={target === "SUSPENDED" ? "red" : "teal"}
                onClick={() => setStatusAction({ user, target })}
              >
                {target === "SUSPENDED"
                  ? t("actions.suspend")
                  : t("actions.reactivate")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        );
      },
    },
  ];
  const resetPage = () => setPage(1);

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-end">
        <Stack gap={3}>
          <Title order={1}>{t("title")}</Title>
          <Text c={uiColors.textSecondary}>{t("description")}</Text>
        </Stack>
        <Button
          color={accentColor}
          autoContrast
          leftSection={<IconUserPlus size={17} />}
          onClick={() => setEditor("create")}
        >
          {t("actions.create")}
        </Button>
      </Group>
      <Group align="flex-end" gap="sm">
        <TextInput
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            resetPage();
          }}
          placeholder={t("filters.search")}
          aria-label={t("filters.search")}
          leftSection={<IconSearch size={16} />}
          style={{ flex: 1 }}
          miw={240}
        />
        <Select
          value={role}
          onChange={(value) => {
            setRole((value ?? "all") as typeof role);
            resetPage();
          }}
          data={["all", "CUSTOMER", "OWNER", "STAFF", "ADMIN"].map((value) => ({
            value,
            label: value === "all" ? t("filters.allRoles") : value,
          }))}
          allowDeselect={false}
          aria-label={t("filters.role")}
          w={160}
        />
        <Select
          value={status}
          onChange={(value) => {
            setStatus((value ?? "all") as typeof status);
            resetPage();
          }}
          data={["all", "ACTIVE", "SUSPENDED", "CLOSED"].map((value) => ({
            value,
            label: value === "all" ? t("filters.allStatuses") : t(`statuses.${value}`),
          }))}
          allowDeselect={false}
          aria-label={t("filters.status")}
          w={170}
        />
      </Group>
      {usersQuery.isError ? <Alert color="red" title={t("loadError")} /> : null}
      <DataTable
        withTableBorder
        striped
        highlightOnHover
        minHeight={180}
        records={usersQuery.data?.items ?? []}
        fetching={usersQuery.isFetching}
        columns={columns}
        idAccessor="id"
        page={page}
        onPageChange={setPage}
        totalRecords={usersQuery.data?.totalElements ?? 0}
        recordsPerPage={pageSize}
        onRecordsPerPageChange={(value) => {
          setPageSize(value);
          resetPage();
        }}
        recordsPerPageOptions={pageSizes}
        recordsPerPageLabel={t("pagination.rowsPerPage")}
        noRecordsText={t("empty")}
      />
      <StatusActionDialog
        opened={statusAction !== null}
        title={statusAction?.target === "SUSPENDED"
          ? t("actions.suspendTitle", { name: statusAction.user.name })
          : t("actions.reactivateTitle", { name: statusAction?.user.name ?? "" })}
        description={statusAction?.target === "SUSPENDED"
          ? t("actions.suspendDescription")
          : t("actions.reactivateDescription")}
        cancelLabel={t("actions.cancel")}
        confirmLabel={statusAction?.target === "SUSPENDED"
          ? t("actions.suspend")
          : t("actions.reactivate")}
        danger={statusAction?.target === "SUSPENDED"}
        loading={statusMutation.isPending}
        onClose={() => {
          if (!statusMutation.isPending) setStatusAction(null);
        }}
        onConfirm={() => {
          if (statusAction) statusMutation.mutate(statusAction);
        }}
      />
      {editor !== null ? (
        <SystemAdminUserDialog
          key={editor === "create" ? "create" : editor.id}
          user={editor === "create" ? null : editor}
          submitting={saveMutation.isPending}
          onClose={() => {
            if (!saveMutation.isPending) setEditor(null);
          }}
          onSubmit={(input, birthDate) => saveMutation.mutate({ input, birthDate })}
        />
      ) : null}
      {passwordUser ? (
        <ResetPasswordDialog
          key={passwordUser.id}
          user={passwordUser}
          submitting={resetPasswordMutation.isPending}
          onClose={() => {
            if (!resetPasswordMutation.isPending) setPasswordUser(null);
          }}
          onSubmit={(newPassword) => resetPasswordMutation.mutate({
            user: passwordUser,
            newPassword,
          })}
        />
      ) : null}
    </Stack>
  );
}
