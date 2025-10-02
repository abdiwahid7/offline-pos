import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Logout() {
  const navigate = useNavigate();
  useEffect(() => {
    // TODO: Add logout logic here (clear auth, etc.)
    navigate("/login");
  }, [navigate]);
  return <div>Logging out...</div>;
}
