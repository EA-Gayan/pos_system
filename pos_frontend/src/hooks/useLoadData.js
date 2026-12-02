import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getUserData } from "../https";
import { removeUser, setUser } from "../redux/slices/userSlice";

const AUTH_KEYS = ["isAuthorized", "role", "name"];

/**
 * Confirms a saved login with the server once when the app loads, so the role
 * used for routing comes from the database, not from editable localStorage.
 * A rejected session (401) signs the user out; a network error keeps them
 * signed in so the till still opens when the connection is flaky.
 */
const useLoadData = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem("isAuthorized") !== "true") return;
    let cancelled = false;

    getUserData()
      .then(({ data }) => {
        if (cancelled) return;
        const user = data.data;
        dispatch(setUser(user));
        localStorage.setItem("role", user.role);
        localStorage.setItem("name", user.name);
      })
      .catch((error) => {
        if (cancelled || error?.response?.status !== 401) return;
        AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
        dispatch(removeUser());
        navigate("/auth", { replace: true });
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, navigate]);
};

export default useLoadData;
