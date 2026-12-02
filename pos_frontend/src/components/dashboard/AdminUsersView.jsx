import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { enqueueSnackbar } from "notistack";
import { useSelector } from "react-redux";
import { FaPlus, FaSearch, FaTrash, FaUserShield } from "react-icons/fa";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { IoMdClose } from "react-icons/io";
import {
  createUserAccount,
  deleteUserAccount,
  getUserAccounts,
} from "../../https";
import { UserRoles } from "../../enum/userRoles";
import Table from "../shared/Table";
import ConfirmationPopup from "../shared/ConfirmationPopup";

const apiError = (err, fallback) => err?.response?.data?.message || fallback;

const ROLE_OPTIONS = [
  { role: UserRoles.WAITER, hint: "Tables and table orders" },
  { role: UserRoles.CASHIER, hint: "Billing, orders and expenses" },
  { role: UserRoles.ADMIN, hint: "Everything, incl. this dashboard" },
];

const ROLE_BADGE = {
  [UserRoles.ADMIN]: "bg-red-500/15 text-red-300 border-red-500/30",
  [UserRoles.CASHIER]: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  [UserRoles.WAITER]: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: UserRoles.WAITER,
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const UserFormModal = ({ onClose }) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useMutation({
    mutationFn: createUserAccount,
    onSuccess: () => {
      enqueueSnackbar("Account created!", { variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["userAccounts"] });
      onClose();
    },
    onError: (err) =>
      enqueueSnackbar(apiError(err, "Failed to create the account!"), {
        variant: "error",
      }),
  });

  const update = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const data = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };
    if (!data.name || !data.email || !data.phone || !data.password) {
      return enqueueSnackbar("Fill in every field.", { variant: "warning" });
    }
    if (!/^\d{10}$/.test(data.phone)) {
      return enqueueSnackbar("Phone number must be 10 digits.", {
        variant: "warning",
      });
    }
    mutation.mutate(data);
  };

  const input =
    "w-full bg-elevated text-fg text-sm px-3 py-2.5 rounded-xl border border-line-strong focus:border-[#f6b100] focus:outline-none";
  const label = "block text-xs font-semibold text-fg-dim mb-1.5";

  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 px-4">
      <form
        onSubmit={submit}
        className="bg-app border border-line rounded-2xl shadow-xl w-full max-w-md max-h-[92vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center px-5 py-4 border-b border-line">
          <h2 className="text-base font-bold text-fg">Add User Account</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-fg-dim hover:text-fg text-xl cursor-pointer"
          >
            <IoMdClose />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className={label}>Name</label>
            <input
              autoFocus
              className={input}
              value={form.name}
              onChange={update("name")}
              placeholder="Employee name"
            />
          </div>
          <div>
            <label className={label}>Email (used to log in)</label>
            <input
              type="email"
              autoComplete="off"
              className={input}
              value={form.email}
              onChange={update("email")}
              placeholder="name@example.com"
            />
          </div>
          <div>
            <label className={label}>Phone</label>
            <input
              inputMode="numeric"
              className={input}
              value={form.phone}
              onChange={update("phone")}
              placeholder="07XXXXXXXX"
            />
          </div>
          <div>
            <label className={label}>Password</label>
            <div className="flex items-center bg-elevated rounded-xl border border-line-strong focus-within:border-[#f6b100]">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                className="flex-1 min-w-0 bg-transparent text-fg text-sm px-3 py-2.5 focus:outline-none"
                value={form.password}
                onChange={update("password")}
                placeholder="Password for this login"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="px-3 text-fg-dim hover:text-fg cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <div>
            <label className={label}>Role</label>
            <div className="grid grid-cols-3 gap-2">
              {ROLE_OPTIONS.map(({ role, hint }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, role }))}
                  className={`rounded-xl border px-2 py-2.5 text-left cursor-pointer transition ${
                    form.role === role
                      ? "bg-[#f6b100]/15 border-[#f6b100] text-fg"
                      : "bg-elevated border-line-strong text-fg-dim hover:text-fg"
                  }`}
                >
                  <span className="block text-sm font-semibold">{role}</span>
                  <span className="block text-[10px] leading-tight mt-0.5 text-fg-dim">
                    {hint}
                  </span>
                </button>
              ))}
            </div>
            {form.role === UserRoles.ADMIN && (
              <p className="text-[11px] text-red-300 mt-2">
                Admins can see salaries and reports and can delete data. Only give
                this to people you trust.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-[#f6b100] hover:bg-yellow-400 text-black font-semibold text-sm py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
          >
            {mutation.isPending ? "Creating..." : "Create Account"}
          </button>
        </div>
      </form>
    </div>
  );
};

const AdminUsersView = () => {
  const queryClient = useQueryClient();
  const currentEmail = useSelector((state) => state.user.email);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: res, isLoading } = useQuery({
    queryKey: ["userAccounts"],
    queryFn: getUserAccounts,
  });
  const users = useMemo(() => res?.data?.data || [], [res]);
  const adminCount = users.filter((u) => u.role === UserRoles.ADMIN).length;

  const deleteMutation = useMutation({
    mutationFn: deleteUserAccount,
    onSuccess: () => {
      enqueueSnackbar("Account deleted!", { variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["userAccounts"] });
      setDeleteTarget(null);
    },
    onError: (err) =>
      enqueueSnackbar(apiError(err, "Failed to delete the account!"), {
        variant: "error",
      }),
  });

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.name, u.email, u.phone, u.role].some((v) =>
        String(v || "").toLowerCase().includes(q)
      )
    );
  }, [users, searchTerm]);

  const renderRow = (row, index) => {
    const isYou = Boolean(currentEmail) && row.email === currentEmail;
    return (
      <tr
        key={row._id || index}
        className="border-b border-line-strong hover:bg-elevated transition-colors duration-150"
      >
        <td className="p-4 font-semibold text-fg">
          <div className="flex items-center gap-2">
            <span>{row.name}</span>
            {isYou && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#f6b100]/20 text-accent">
                You
              </span>
            )}
          </div>
        </td>
        <td className="p-4 text-fg-soft">{row.email}</td>
        <td className="p-4 text-fg-soft">{row.phone}</td>
        <td className="p-4">
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
              ROLE_BADGE[row.role] || "bg-muted text-fg-dim border-line-strong"
            }`}
          >
            {row.role}
          </span>
        </td>
        <td className="p-4 text-fg-dim text-sm">{formatDate(row.createdAt)}</td>
        <td className="p-4">
          <div className="flex items-center justify-center">
            <button
              onClick={() => setDeleteTarget(row)}
              disabled={isYou}
              className="p-2 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/25 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              title={isYou ? "You can't delete your own account" : "Delete account"}
            >
              <FaTrash className="text-sm" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg sm:text-xl font-bold text-fg tracking-wide">
              User Accounts
            </h2>
            <span className="bg-[#f6b100]/20 text-accent border border-[#f6b100]/30 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {users.length} Total
            </span>
            <span className="bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {adminCount} Admin{adminCount === 1 ? "" : "s"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-fg-dim mt-0.5">
            Logins for the POS. There is no public sign-up — create an account here
            for each staff member, and delete any account you don't recognise.
          </p>
        </div>

        <button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 self-start md:self-auto bg-[#f6b100] hover:bg-yellow-400 text-black font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-all shadow-md cursor-pointer shrink-0"
        >
          <FaPlus className="text-xs" />
          <span>Add Account</span>
        </button>
      </div>

      <div className="bg-app border border-line rounded-2xl p-3 sm:p-4">
        <div className="relative w-full sm:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email or role..."
            className="w-full bg-elevated text-fg text-xs sm:text-sm pl-9 pr-3 py-2 rounded-xl border border-line-strong focus:border-[#f6b100] focus:outline-none transition"
          />
        </div>
      </div>

      <div className="flex-1 bg-app border border-line rounded-2xl overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          {isLoading ? (
            <p className="p-12 text-center text-sm text-gray-500">Loading...</p>
          ) : filtered.length > 0 ? (
            <Table
              headers={["Name", "Email", "Phone", "Role", "Created", "Actions"]}
              data={filtered}
              renderRow={renderRow}
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center h-full">
              <FaUserShield className="text-4xl text-gray-600 mb-3" />
              <h3 className="text-base font-semibold text-fg-soft">
                {searchTerm ? "No matching accounts" : "No accounts found"}
              </h3>
              {searchTerm && (
                <p className="text-xs text-gray-500 mt-1">
                  No accounts match "{searchTerm}".
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {isFormOpen && <UserFormModal onClose={() => setIsFormOpen(false)} />}

      {deleteTarget && (
        <ConfirmationPopup
          title="Delete user account"
          message={`Delete the ${deleteTarget.role} account for "${deleteTarget.name}" (${deleteTarget.email})? They will be logged out and can't sign in again.`}
          onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default AdminUsersView;
