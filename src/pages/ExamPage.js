// src/pages/ExamPage.js
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";

const preguntasEjemplo = {
  propedeutico: [
    { id: 1, pregunta: "¿Cuál es la capital de México?", opciones: ["CDMX", "Guadalajara", "Monterrey"], correcta: 0 },
    { id: 2, pregunta: "¿Cuánto es 2 + 2?", opciones: ["3", "4", "5"], correcta: 1 },
  ],
  conocimientos: [
    { id: 1, pregunta: "¿Qué es React?", opciones: ["Framework", "Librería", "Lenguaje"], correcta: 1 },
    { id: 2, pregunta: "¿Qué lenguaje usa Firebase?", opciones: ["JavaScript", "Python", "Java"], correcta: 0 },
  ],
};

export default function ExamPage() {
  const { tipo, uid } = useParams();
  const navigate = useNavigate();

  const [respuestas, setRespuestas] = useState({});
  const [examenValido, setExamenValido] = useState(false);
  const [nombreAlumno, setNombreAlumno] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    // Validar que el usuario y tipo de examen existan en Firestore
    async function validarAlumno() {
      const docRef = doc(db, "usuarios", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.examenAsignado === tipo) {
          setExamenValido(true);
          setNombreAlumno(data.nombre);
        } else {
          setMensaje("No estás asignado a este tipo de examen");
        }
      } else {
        setMensaje("Usuario no encontrado");
      }
    }
    validarAlumno();
  }, [tipo, uid]);

  const preguntas = preguntasEjemplo[tipo] || [];

  const handleChange = (pregId, opcionIdx) => {
    setRespuestas((prev) => ({ ...prev, [pregId]: opcionIdx }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validar que todas estén contestadas
    if (Object.keys(respuestas).length !== preguntas.length) {
      setMensaje("Por favor responde todas las preguntas.");
      return;
    }

    // Calcular puntuación
    let correctas = 0;
    preguntas.forEach(({ id, correcta }) => {
      if (respuestas[id] === correcta) correctas++;
    });

    // Guardar resultado en Firestore
    const resultado = {
      uid,
      nombre: nombreAlumno,
      tipoExamen: tipo,
      fecha: new Date().toISOString(),
      respuestas,
      puntuacion: correctas,
      totalPreguntas: preguntas.length,
    };

    await setDoc(doc(db, "resultadosExamen", uid), resultado);

    // Actualizar estado examen en usuario
    await setDoc(doc(db, "usuarios", uid), { estadoExamen: "completado" }, { merge: true });

    setMensaje(`Examen terminado. Tu puntuación es ${correctas} de ${preguntas.length}`);

    // Opcional: redirigir después de unos segundos
    setTimeout(() => {
      navigate("/");
    }, 5000);
  };

  if (!examenValido) return <p>{mensaje || "Validando examen..."}</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>Examen {tipo === "propedeutico" ? "Propedéutico" : "De Conocimientos"}</h2>
      <p>Alumno: {nombreAlumno}</p>
      <form onSubmit={handleSubmit}>
        {preguntas.map(({ id, pregunta, opciones }) => (
          <div key={id} style={{ marginBottom: "1rem" }}>
            <p><strong>{pregunta}</strong></p>
            {opciones.map((opcion, idx) => (
              <label key={idx} style={{ display: "block" }}>
                <input
                  type="radio"
                  name={`pregunta-${id}`}
                  value={idx}
                  checked={respuestas[id] === idx}
                  onChange={() => handleChange(id, idx)}
                  required
                />{" "}
                {opcion}
              </label>
            ))}
          </div>
        ))}
        <button type="submit">Enviar respuestas</button>
      </form>
      {mensaje && <p>{mensaje}</p>}
    </div>
  );
}
