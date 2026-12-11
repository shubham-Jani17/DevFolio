export default function AuthLayout({ children }) {
  return (
    <div className="admin-root">
      <div className="adm-auth-shell">{children}</div>
    </div>
  )
}
