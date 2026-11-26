import AuthProvider from "@/contexts/auth/auth-provider";
import AuthLayout from "@/layouts/auth-layout";

export default function RootLayout() {
  return (
    <AuthProvider>
      <AuthLayout />
    </AuthProvider>
  );
}
