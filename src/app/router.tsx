import { createBrowserRouter } from "react-router-dom"
import { AuthenticatedLayout } from "@/layouts/authenticated-layout"
import { GuestLayout } from "@/layouts/guest-layout"
import { DashboardPage } from "@/features/dashboard/pages/dashboard-page"
import { CategoriesPage } from "@/features/categories/pages/categories-page"
import { RecurringPage } from "@/features/recurring/pages/recurring-page"
import { TransactionsPage } from "@/features/transactions/pages/transactions-page"
import { TransactionFormPage } from "@/features/transactions/pages/transaction-form-page"
import { LoginPage } from "@/features/auth/pages/login-page"
import { ForgotPasswordPage } from "@/features/auth/pages/forgot-password-page"
import { RegisterPage } from "@/features/auth/pages/register-page"
import { ResetPasswordPage } from "@/features/auth/pages/reset-password-page"
import { VerifyEmailPage } from "@/features/auth/pages/verify-email-page"
import { ProfilePage } from "@/features/profile/pages/profile-page"
import { UsersPage } from "@/features/admin/pages/users-page"
import { UserFormPage } from "@/features/admin/pages/user-form-page"
import { ReceiptsPage } from "@/features/receipts/pages/ReceiptsPage"
import { ReceiptUploadPage } from "@/features/receipts/pages/ReceiptUploadPage"
import { ReceiptReviewPage } from "@/features/receipts/pages/ReceiptReviewPage"

/**
 * Application routes, mirroring the Laravel/Inertia page map: guest routes
 * (auth screens) under `GuestLayout`, workspace routes under
 * `AuthenticatedLayout`, and unknown paths falling back to sign-in.
 */
export const router = createBrowserRouter([
  {
    element: <GuestLayout />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/verify-email", element: <VerifyEmailPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <AuthenticatedLayout />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/categories", element: <CategoriesPage /> },
      { path: "/recurring", element: <RecurringPage /> },
      { path: "/receipts", element: <ReceiptsPage /> },
      { path: "/receipts/upload", element: <ReceiptUploadPage /> },
      { path: "/receipts/:receiptId/review", element: <ReceiptReviewPage /> },
      { path: "/transactions", element: <TransactionsPage /> },
      { path: "/transactions/new", element: <TransactionFormPage /> },
      { path: "/transactions/:id/edit", element: <TransactionFormPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/maintenance/users", element: <UsersPage /> },
      { path: "/maintenance/users/new", element: <UserFormPage /> },
      { path: "/maintenance/users/:userId/edit", element: <UserFormPage /> },
    ],
  },
  { path: "*", element: <LoginPage /> },
])