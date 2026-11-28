import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import toast from "../../../components/ui/Toast";
import errorMappingMessage from "../../../components/utility/errorMappingMessage";
import { getRedirectPathByRole } from "../../../utils/auth";
import { authStore } from "../../../utils/authStore";
import * as api from "./auth.api";
import type {
  ChangePasswordRequest,
  GoogleRegisterRequest,
  RegisterRequest,
} from "./auth.type";
import { useTranslation } from "react-i18next";

export function useLoginMutation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      api.login(credentials),
    onSuccess: ({ data }) => {
      if (!data) throw new Error("Login failed");

      if (data.user) {
        authStore.set({ user: data.user, accessToken: data.accessToken });
      }

      queryClient.setQueryData(["userProfile"], { data: data.user });
      toast.success("Login success");

      router.invalidate().then(() => {
        router.navigate({ to: getRedirectPathByRole(data.user) });
      });
    },
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}
export function useGoogleLoginMutation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (credentials: { token: string }) =>
      api.googleLogin(credentials),
    onSuccess: ({ data }) => {
      if (!data) throw new Error("Login failed");

      if (data.user) {
        authStore.set({ user: data.user, accessToken: data.accessToken });
      }

      queryClient.setQueryData(["userProfile"], { data: data.user });
      toast.success("Login success");

      router.invalidate().then(() => {
        router.navigate({ to: getRedirectPathByRole(data.user) });
      });
    },
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}

export function useRegisterMutation() {
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (credentials: RegisterRequest) => api.register(credentials),
    onSuccess: () => toast.success("Register success"),
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}

export function useGoogleRegisterMutation() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: GoogleRegisterRequest) =>
      api.googleRegister(credentials),
    onSuccess: ({ data }) => {
      toast.success("Email verified successfully");
      router.navigate({ to: getRedirectPathByRole(data?.user), replace: true });
      if (data?.user)
        queryClient.setQueryData(["userProfile"], { data: data.user });
    },
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}

export function useLogoutMutation() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async () => api.logout(),
    onSuccess: () => {
      authStore.clear();
      queryClient.clear();
      router.navigate({ to: "/login", replace: true });
      toast.success("Logout success");
    },
    onError: (err) => {
      authStore.clear();
      queryClient.clear();
      router.navigate({ to: "/login", replace: true });
      toast.error(t(errorMappingMessage(err)));
    },
  });
}

export function useResendVerifyEmailMutation() {
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (email: string) => api.resendVerifyEmail(email),
    onSuccess: () => toast.success("Verification email resent successfully"),
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}

export function useVerifyEmailMutation() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: ({
      email,
      plainToken,
    }: {
      email: string;
      plainToken: string;
    }) => api.verifyEmail(email, plainToken),
    onSuccess: ({ data }) => {
      toast.success("Email verified successfully");
      router.navigate({ to: getRedirectPathByRole(data?.user), replace: true });
      if (data?.user)
        queryClient.setQueryData(["userProfile"], { data: data.user });
    },
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: (email: string) => api.forgotPassword(email),
    onError: (error: any) =>
      toast.error(error?.message || "Gagal mengirim tautan reset"),
  });
}

export function useResetPasswordMutation() {
  const { t } = useTranslation();
  const router = useRouter();
  return useMutation({
    mutationFn: ({
      token,
      newPassword,
    }: {
      token: string;
      newPassword: string;
    }) => api.resetPassword(token, newPassword),
    onSuccess: () => {
      toast.success("Kata sandi berhasil diperbarui. Silakan login.");
      router.navigate({ to: "/login", replace: true });
    },
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}

export function useChangePasswordMutation() {
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (data: ChangePasswordRequest) => api.changePassword(data),
    onSuccess: (response: any) =>
      toast.success(response?.message || "Kata sandi berhasil diperbarui"),
    onError: (err) => toast.error(t(errorMappingMessage(err))),
  });
}
