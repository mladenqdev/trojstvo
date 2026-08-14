import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(name);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (userName) => {
    setName(userName);
    setError("");
    setLoading(true);

    try {
      await login(userName);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative">
      {/* Background image with dark overlay */}
      <div
        className="absolute inset-0 bg-cover bg-no-repeat"
        style={{
          backgroundImage: "url(/jv.jpg)",
          backgroundPosition: "center 20%",
        }}
      />
      <div className="absolute inset-0 bg-black/70" />

      {/* Content */}
      <div className="w-full max-w-sm relative z-10">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-white mb-2">Тројство</h1>
        </div>

        <div className="bg-dark-card/80 backdrop-blur-sm rounded-lg p-6 border border-dark-border/50">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                Твоје име
              </label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Унеси име..."
                className="w-full px-4 py-3 bg-dark-bg border border-dark-border rounded-lg
                         text-white text-base placeholder-gray-500 focus:border-gray-500
                         focus:ring-1 focus:ring-gray-500 transition-colors"
                disabled={loading}
              />
            </div>

            {error && <p className="text-accent-danger text-sm">{error}</p>}

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="w-full py-3 bg-white hover:bg-gray-200
                       text-black font-medium rounded-lg transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Пријава..." : "Пријави се"}
            </button>
          </form>

          <div className="mt-6">
            <p className="text-center text-gray-500 text-sm mb-3">
              Или изабери:
            </p>
            <div className="flex gap-2">
              {[
                { label: "Младен", value: "mladen" },
                { label: "Богдан", value: "bogdan" },
                { label: "Драган", value: "dragan" },
              ].map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => handleQuickLogin(value)}
                  disabled={loading}
                  className="flex-1 py-2 bg-dark-hover hover:bg-dark-border
                           text-gray-300 text-sm rounded-lg transition-colors
                           disabled:opacity-50"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
