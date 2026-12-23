
import { useState } from "react";
import axios from "axios";

function Login({ onLogin, onRegister }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/api/login/",
        {
          username,
          password
        }
      );

      console.log("LOGIN RESPONSE:", response.data);

      if (!response.data.token) {
        setError("Token not received from Django!");
        return;
      }

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("username", response.data.username);

      onLogin();

    } catch (error) {
      console.log("LOGIN ERROR:", error.response?.data || error.message);

      setError(
        error.response?.data?.error ||
        "Login failed. Check your username and password."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-form" onSubmit={handleLogin}>
        <h2>Smart Shopping</h2>
        <p>Welcome Back! Please Login</p>

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p>
          Don't have an account?{" "}
          <span
            onClick={onRegister}
            style={{ color: "blue", cursor: "pointer" }}
          >
            Register
          </span>
        </p>
      </form>
    </div>
  );
}

export default Login;
