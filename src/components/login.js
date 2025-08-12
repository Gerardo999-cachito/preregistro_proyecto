import React, { useState, useEffect } from "react";
import { auth, db } from "../firebaseConfig";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import "../styles/login.css";

export default function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Estado para almacenar temporalmente los datos del alumno para navegar
  const [alumnoData, setAlumnoData] = useState(null);

  const clearFields = () => {
    setEmail("");
    setPassword("");
    setName("");
    setError("");
  };

  useEffect(() => {
    clearFields();
  }, [isLogin]);

  // Efecto para navegar al panel alumno cuando alumnoData se actualiza
  useEffect(() => {
    if (alumnoData) {
      navigate("/alumno-panel", { state: { alumno: alumnoData } });
    }
  }, [alumnoData, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isLogin) {
      try {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
        const user = userCredential.user;

        // Intentar obtener datos de la colección "users" por ID (UID)
        let userDocRef = doc(db, "users", user.uid);
        let userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();

          if (userData.role === "admin") {
            navigate("/admin");
          } else if (userData.role === "aspirante") {
            navigate("/dashboard");
          } else if (userData.role === "alumno") {
            // Por si un alumno también está en "users"
            setAlumnoData(userData);
          } else {
            navigate("/dashboard");
          }
        } else {
          // Si no existe en "users", buscar en "alumnos" por campo uid (no por ID)
          const alumnosRef = collection(db, "alumnos");
          const q = query(alumnosRef, where("uid", "==", user.uid));
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            // Tomamos el primer doc (uid debe ser único)
            const alumnoDoc = querySnapshot.docs[0];
            const alumno = alumnoDoc.data();
            setAlumnoData(alumno);
          } else {
            setError("No se encontraron datos de usuario en ninguna colección.");
          }
        }
      } catch (err) {
        setError(err.message);
      }
    } else {
      // Registro de nuevo usuario en "users"
      try {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
          name,
          email,
          role: "aspirante",
        });

        alert("Usuario registrado con éxito");
        setIsLogin(true);
        clearFields();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  return (
    <div className="auth-container">
      <h2>{isLogin ? "Iniciar Sesión" : "Registrar Usuario"}</h2>
      <form onSubmit={handleSubmit}>
        {!isLogin && (
          <input
            type="text"
            placeholder="Nombre completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <input
          type="email"
          placeholder="Correo electrónico"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">{isLogin ? "Ingresar" : "Registrarse"}</button>
      </form>
      <p className="error">{error}</p>
      <p className="toggle">
        {isLogin ? "¿No tienes cuenta?" : "¿Ya tienes cuenta?"}{" "}
        <button type="button" onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? "Regístrate" : "Iniciar Sesión"}
        </button>
      </p>
    </div>
  );
}
