// src/components/ExamResults.js
import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

export default function ExamResults() {
  const [resultados, setResultados] = useState([]);

  useEffect(() => {
    async function fetchResultados() {
      const querySnapshot = await getDocs(collection(db, "resultadosExamen"));
      const data = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setResultados(data);
    }
    fetchResultados();
  }, []);

  return (
    <div>
      <h2>Resultados de Exámenes</h2>
      {resultados.length === 0 ? (
        <p>No hay resultados aún.</p>
      ) : (
        <table border="1" cellPadding="10">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Tipo Examen</th>
              <th>Fecha</th>
              <th>Puntuación</th>
              <th>Total Preguntas</th>
            </tr>
          </thead>
          <tbody>
            {resultados.map(({ id, nombre, tipoExamen, fecha, puntuacion, totalPreguntas }) => (
              <tr key={id}>
                <td>{nombre}</td>
                <td>{tipoExamen}</td>
                <td>{new Date(fecha).toLocaleString()}</td>
                <td>{puntuacion}</td>
                <td>{totalPreguntas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
