import React, { useState } from "react";
import { Lock, Eye, EyeOff, Save, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const passwordRequirements = [
  { test: /.{8,}/, label: "At least 8 characters" },
  { test: /[A-Z]/, label: "At least one uppercase letter" },
  { test: /[a-z]/, label: "At least one lowercase letter" },
  { test: /[0-9]/, label: "At least one number" },
  { test: /[^A-Za-z0-9]/, label: "At least one special character" },
];

function getPasswordStrength(password: string) {
  let score = 0;
  passwordRequirements.forEach((r) => {
    if (r.test.test(password)) score++;
  });
  if (score <= 2) return { label: "Weak", color: "red" };
  if (score === 3 || score === 4) return { label: "Medium", color: "orange" };
  if (score === 5) return { label: "Strong", color: "green" };
  return { label: "Weak", color: "red" };
}

const ChangePassword: React.FC = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const requirementsMet = passwordRequirements.map((r) =>
    r.test.test(formData.newPassword)
  );
  const allRequirementsMet = requirementsMet.every(Boolean);
  const passwordsMatch =
    formData.newPassword === formData.confirmPassword &&
    formData.newPassword.length > 0;
  const strength = getPasswordStrength(formData.newPassword);

  const canSubmit =
    formData.currentPassword &&
    allRequirementsMet &&
    passwordsMatch &&
    !isLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage({ type: "", text: "" });
    try {
      // Use Electron IPC or fetch API as appropriate for your app
      const result = await window.electron.invoke("update-user-password", {
        username: user?.username,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });
      if (result.success) {
        setMessage({ type: "success", text: "Password changed successfully!" });
        setFormData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        setMessage({
          type: "error",
          text: result.message || "Failed to change password.",
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: "Failed to change password. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = (field: "current" | "new" | "confirm") => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Link
            to="/"
            className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Change Password
            </h1>
            <p className="text-gray-600 mt-1">Update your account password</p>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-6">
            <div className="bg-blue-100 p-3 rounded-full">
              <Lock className="text-blue-600" size={24} />
            </div>
            <div className="ml-4">
              <h2 className="text-xl font-semibold text-gray-900">
                Security Settings
              </h2>
              <p className="text-gray-600">User: {user?.username}</p>
            </div>
          </div>

          {message.text && (
            <div
              className={`mb-4 p-3 rounded-lg ${
                message.type === "success"
                  ? "bg-green-50 border border-green-200 text-green-700"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.current ? "text" : "password"}
                  value={formData.currentPassword}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      currentPassword: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility("current")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPasswords.current ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.new ? "text" : "password"}
                  value={formData.newPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, newPassword: e.target.value })
                  }
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility("new")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="mt-2 flex items-center">
                <span
                  className={`font-semibold mr-2 text-${strength.color}-600`}
                >
                  {strength.label}
                </span>
                <div className="flex-1 h-2 rounded bg-gray-200 overflow-hidden">
                  <div
                    className={`h-2 bg-${strength.color}-500`}
                    style={{
                      width: `${
                        (requirementsMet.filter(Boolean).length /
                          passwordRequirements.length) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.confirm ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      confirmPassword: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility("confirm")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPasswords.confirm ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
              {formData.confirmPassword && !passwordsMatch && (
                <div className="text-red-600 text-sm mt-1">
                  Passwords do not match.
                </div>
              )}
            </div>

            <div className="mb-4">
              <div className="font-medium mb-1">Password Requirements:</div>
              <ul className="list-none pl-0">
                {passwordRequirements.map((r, i) => (
                  <li key={r.label} className="flex items-center text-sm mb-1">
                    <span
                      className={`inline-block w-4 h-4 mr-2 rounded-full border-2 ${
                        requirementsMet[i]
                          ? "border-green-500 bg-green-500"
                          : "border-gray-400 bg-white"
                      }`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {requirementsMet[i] && (
                        <svg
                          className="w-3 h-3 text-white"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </span>
                    <span
                      className={
                        requirementsMet[i] ? "text-green-700" : "text-gray-700"
                      }
                    >
                      {r.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Save size={20} className="mr-2" />
                    Change Password
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChangePassword;
