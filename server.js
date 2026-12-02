require("dotenv").config();

const express = require("express");
const sql = require("mssql");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));


const JWT_SECRET = process.env.JWT_SECRET;

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

const getPool = () => sql.connect(dbConfig);

const PRIORIDADES = ["Alta", "Media", "Baja"];
const ESTADOS = ["Pendiente", "En proceso", "Completada"];

const ruta = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err.message);

    if (err.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Operación no permitida: el registro está relacionado con otros datos (por ejemplo, tiene tareas o pedidos asignados)."
      });
    }

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({ success: false, message: "Ya existe un registro con ese valor (email o nombre repetido)." });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

const noEncontrado = (res, que) => 
  res.status(404).json({ success: false, message: `${que} no encontrado` });

//Login
app.post("/login", ruta(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email y contraseña son obligatorios" });
  }

  const pool = await getPool();
  const result = await pool.request()
    .input("Email", sql.NVarChar, email)
    .input("Password", sql.NVarChar, password)
    .query("SELECT UsuarioID, Nombre, Email FROM Usuarios WHERE Email = @Email AND Password = @Password");

  if (result.recordset.length === 0) {
    return res.status(401).json({ success: false, message: "❌ Email o contraseña incorrectos" });
  }

  const user = result.recordset[0];
  const token = jwt.sign({ id: user.UsuarioID, nombre: user.Nombre }, JWT_SECRET, { expiresIn: "1h" });

  res.json({ success: true, message: `✅ Bienvenido ${user.Nombre}`, usuario: user, token });
}));


function verificarToken(req, res, next) {
  const cabecera = req.headers.authorization || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: "Debes iniciar sesión" });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: "Sesión inválida o expirada" });
  }
}
app.use(["/usuarios", "/categorias", "/tareas"], verificarToken);

app.get("/usuarios", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .query("SELECT UsuarioID, Nombre, Email FROM Usuarios ORDER BY UsuarioID");
  res.json(result.recordset);
}));

app.get("/usuarios/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("UsuarioID", sql.Int, req.params.id)
    .query("SELECT UsuarioID, Nombre, Email FROM Usuarios WHERE UsuarioID = @UsuarioID");

  if (result.recordset.length === 0) return noEncontrado(res, "Usuario");
  res.json(result.recordset[0]);
}));

app.post("/usuarios", ruta(async (req, res) => {
  const { Nombre, Email, Password } = req.body;
  if (!Nombre || !Email) {
    return res.status(400).json({ success: false, message: "Nombre y Email son obligatorios" });
  }

  const pool = await getPool();
  await pool.request()
    .input("Nombre", sql.NVarChar, Nombre)
    .input("Email", sql.NVarChar, Email)
    .input("Password", sql.NVarChar, Password || "1234")
    .query("INSERT INTO Usuarios (Nombre, Email, Password) VALUES (@Nombre, @Email, @Password)");

  res.status(201).json({ success: true, message: "✅ Usuario agregado" });
}));

app.put("/usuarios/:id", ruta(async (req, res) => {
  const { Nombre, Email, Password } = req.body;
  if (!Nombre || !Email) {
    return res.status(400).json({ success: false, message: "Nombre y Email son obligatorios" });
  }

  const pool = await getPool();
  const result = await pool.request()
    .input("UsuarioID", sql.Int, req.params.id)
    .input("Nombre", sql.NVarChar, Nombre)
    .input("Email", sql.NVarChar, Email)
    .input("Password", sql.NVarChar, Password || null) // vacío = conserva la anterior
    .query(`UPDATE Usuarios
            SET Nombre = @Nombre, Email = @Email, Password = ISNULL(@Password, Password)
            WHERE UsuarioID = @UsuarioID`);

  if (result.rowsAffected[0] === 0) return noEncontrado(res, "Usuario");
  res.json({ success: true, message: "✅ Usuario actualizado" });
}));

app.delete("/usuarios/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("UsuarioID", sql.Int, req.params.id)
    .query("DELETE FROM Usuarios WHERE UsuarioID = @UsuarioID");

  if (result.rowsAffected[0] === 0) return noEncontrado(res, "Usuario");
  res.json({ success: true, message: "✅ Usuario eliminado" });
}));

//CRUD 
app.get("/categorias", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .query("SELECT CategoriaID, Nombre, Descripcion FROM Categorias ORDER BY CategoriaID");
  res.json(result.recordset);
}));

app.get("/categorias/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("CategoriaID", sql.Int, req.params.id)
    .query("SELECT CategoriaID, Nombre, Descripcion FROM Categorias WHERE CategoriaID = @CategoriaID");

  if (result.recordset.length === 0) return noEncontrado(res, "Categoría");
  res.json(result.recordset[0]);
}));

app.post("/categorias", ruta(async (req, res) => {
  const { Nombre, Descripcion } = req.body;
  if (!Nombre) {
    return res.status(400).json({ success: false, message: "El nombre es obligatorio" });
  }

  const pool = await getPool();
  await pool.request()
    .input("Nombre", sql.NVarChar, Nombre)
    .input("Descripcion", sql.NVarChar, Descripcion || null)
    .query("INSERT INTO Categorias (Nombre, Descripcion) VALUES (@Nombre, @Descripcion)");

  res.status(201).json({ success: true, message: "✅ Categoría agregada" });
}));

app.put("/categorias/:id", ruta(async (req, res) => {
  const { Nombre, Descripcion } = req.body;
  if (!Nombre) {
    return res.status(400).json({ success: false, message: "El nombre es obligatorio" });
  }

  const pool = await getPool();
  const result = await pool.request()
    .input("CategoriaID", sql.Int, req.params.id)
    .input("Nombre", sql.NVarChar, Nombre)
    .input("Descripcion", sql.NVarChar, Descripcion || null)
    .query("UPDATE Categorias SET Nombre = @Nombre, Descripcion = @Descripcion WHERE CategoriaID = @CategoriaID");

  if (result.rowsAffected[0] === 0) return noEncontrado(res, "Categoría");
  res.json({ success: true, message: "✅ Categoría actualizada" });
}));

app.delete("/categorias/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("CategoriaID", sql.Int, req.params.id)
    .query("DELETE FROM Categorias WHERE CategoriaID = @CategoriaID");

  if (result.rowsAffected[0] === 0) return noEncontrado(res, "Categoría");
  res.json({ success: true, message: "✅ Categoría eliminada" });
}));

//CRUD DE TAREAS
const SELECT_TAREAS = `
  SELECT t.TareaID, t.Titulo, t.CategoriaID, t.UsuarioID,
         c.Nombre AS Categoria, u.Nombre AS Monitor,
         t.Prioridad, CONVERT(VARCHAR(10), t.FechaLimite, 23) AS FechaLimite, t.Estado
  FROM Tareas t
  INNER JOIN Categorias c ON t.CategoriaID = c.CategoriaID
  INNER JOIN Usuarios u   ON t.UsuarioID   = u.UsuarioID`;

// Valida el cuerpo de POST y PUT. Devuelve un texto de error o null si todo está bien
function validarTarea(b) {
  if (!b.Titulo || !String(b.Titulo).trim()) return "El título es obligatorio";
  if (!b.CategoriaID || !b.UsuarioID) return "Categoría y monitor son obligatorios";
  if (!b.FechaLimite || isNaN(Date.parse(b.FechaLimite))) return "La fecha límite no es válida";
  if (!PRIORIDADES.includes(b.Prioridad || "Media")) return "Prioridad inválida (Alta, Media o Baja)";
  if (!ESTADOS.includes(b.Estado || "Pendiente")) return "Estado inválido (Pendiente, En proceso o Completada)";
  return null;
}

app.get("/tareas", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(SELECT_TAREAS + " ORDER BY t.TareaID DESC");
  res.json(result.recordset);
}));

app.get("/tareas/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("TareaID", sql.Int, req.params.id)
    .query(SELECT_TAREAS + " WHERE t.TareaID = @TareaID");

  if (result.recordset.length === 0) return noEncontrado(res, "Tarea");
  res.json(result.recordset[0]);
}));

app.post("/tareas", ruta(async (req, res) => {
  const error = validarTarea(req.body);
  if (error) return res.status(400).json({ success: false, message: error });

  const b = req.body;
  const pool = await getPool();
  await pool.request()
    .input("Titulo", sql.NVarChar, String(b.Titulo).trim())
    .input("CategoriaID", sql.Int, b.CategoriaID)
    .input("UsuarioID", sql.Int, b.UsuarioID)
    .input("Prioridad", sql.NVarChar, b.Prioridad || "Media")
    .input("FechaLimite", sql.Date, b.FechaLimite)
    .input("Estado", sql.NVarChar, b.Estado || "Pendiente")
    .query(`INSERT INTO Tareas (Titulo, CategoriaID, UsuarioID, Prioridad, FechaLimite, Estado)
            VALUES (@Titulo, @CategoriaID, @UsuarioID, @Prioridad, @FechaLimite, @Estado)`);

  res.status(201).json({ success: true, message: "✅ Tarea agregada" });
}));

app.put("/tareas/:id", ruta(async (req, res) => {
  const error = validarTarea(req.body);
  if (error) return res.status(400).json({ success: false, message: error });

  const b = req.body;
  const pool = await getPool();
  const result = await pool.request()
    .input("TareaID", sql.Int, req.params.id)
    .input("Titulo", sql.NVarChar, String(b.Titulo).trim())
    .input("CategoriaID", sql.Int, b.CategoriaID)
    .input("UsuarioID", sql.Int, b.UsuarioID)
    .input("Prioridad", sql.NVarChar, b.Prioridad || "Media")
    .input("FechaLimite", sql.Date, b.FechaLimite)
    .input("Estado", sql.NVarChar, b.Estado || "Pendiente")
    .query(`UPDATE Tareas
            SET Titulo = @Titulo, CategoriaID = @CategoriaID, UsuarioID = @UsuarioID,
                Prioridad = @Prioridad, FechaLimite = @FechaLimite, Estado = @Estado
            WHERE TareaID = @TareaID`);

  if (result.rowsAffected[0] === 0) return noEncontrado(res, "Tarea");
  res.json({ success: true, message: "✅ Tarea actualizada" });
}));

app.delete("/tareas/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("TareaID", sql.Int, req.params.id)
    .query("DELETE FROM Tareas WHERE TareaID = @TareaID");

  if (result.rowsAffected[0] === 0) return noEncontrado(res, "Tarea");
  res.json({ success: true, message: "✅ Tarea eliminada" });
}));

//CRUD de productod

// Obtener todos los productos
app.get("/productos", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().query("SELECT * FROM Productos");
  res.json(result.recordset);
}));

//producto por ID
app.get("/productos/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("ProductoID", sql.Int, req.params.id)
    .query("SELECT * FROM Productos WHERE ProductoID=@ProductoID");

  if (result.recordset.length === 0) return res.status(404).send("Producto no encontrado");
  res.json(result.recordset[0]);
}));

// Crear producto
app.post("/productos", ruta(async (req, res) => {
  const { Nombre, Precio } = req.body;
  if (!Nombre || Precio == null) {
    return res.status(400).send("Nombre y Precio son obligatorios");
  }

  const pool = await getPool();
  await pool.request()
    .input("Nombre", sql.NVarChar, Nombre)
    .input("Precio", sql.Decimal(10, 2), Precio)
    .query("INSERT INTO Productos (Nombre, Precio) VALUES (@Nombre, @Precio)");
  res.send("✅ Producto agregado");
}));

// Actualizar producto
app.put("/productos/:id", ruta(async (req, res) => {
  const { Nombre, Precio } = req.body;
  if (!Nombre || Precio == null) {
    return res.status(400).send("Nombre y Precio son obligatorios");
  }

  const pool = await getPool();
  await pool.request()
    .input("ProductoID", sql.Int, req.params.id)
    .input("Nombre", sql.NVarChar, Nombre)
    .input("Precio", sql.Decimal(10, 2), Precio)
    .query("UPDATE Productos SET Nombre=@Nombre, Precio=@Precio WHERE ProductoID=@ProductoID");
  res.send("✅ Producto actualizado");
}));

// Eliminar producto
app.delete("/productos/:id", ruta(async (req, res) => {
  const pool = await getPool();
  await pool.request()
    .input("ProductoID", sql.Int, req.params.id)
    .query("DELETE FROM Productos WHERE ProductoID=@ProductoID");
  res.send("✅ Producto eliminado");
}));

const SELECT_PEDIDOS = `
  SELECT
    p.PedidoID,
    u.Nombre AS Usuario,
    pr.Nombre AS Producto,
    pr.Precio,
    p.Fecha
  FROM Pedidos p
  INNER JOIN Usuarios u ON p.UsuarioID = u.UsuarioID
  INNER JOIN Productos pr ON p.ProductoID = pr.ProductoID`;

// Obtener todos del JOIN 
app.get("/pedidos", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(SELECT_PEDIDOS + " ORDER BY p.PedidoID DESC");
  res.json(result.recordset);
}));

// Obtener un pedido por ID
app.get("/pedidos/:id", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request()
    .input("PedidoID", sql.Int, req.params.id)
    .query(SELECT_PEDIDOS + " WHERE p.PedidoID = @PedidoID");

  if (result.recordset.length === 0) return res.status(404).send("Pedido no encontrado");
  res.json(result.recordset[0]);
}));

// Crear pedido
app.post("/pedidos", ruta(async (req, res) => {
  const { UsuarioID, ProductoID } = req.body;
  if (!UsuarioID || !ProductoID) {
    return res.status(400).send("UsuarioID y ProductoID son obligatorios");
  }

  const pool = await getPool();
  await pool.request()
    .input("UsuarioID", sql.Int, UsuarioID)
    .input("ProductoID", sql.Int, ProductoID)
    .query("INSERT INTO Pedidos (UsuarioID, ProductoID) VALUES (@UsuarioID, @ProductoID)");
  res.send("✅ Pedido agregado");
}));

// Actualizar pedido
app.put("/pedidos/:id", ruta(async (req, res) => {
  const { UsuarioID, ProductoID } = req.body;
  if (!UsuarioID || !ProductoID) {
    return res.status(400).send("UsuarioID y ProductoID son obligatorios");
  }

  const pool = await getPool();
  await pool.request()
    .input("PedidoID", sql.Int, req.params.id)
    .input("UsuarioID", sql.Int, UsuarioID)
    .input("ProductoID", sql.Int, ProductoID)
    .query("UPDATE Pedidos SET UsuarioID = @UsuarioID, ProductoID = @ProductoID WHERE PedidoID = @PedidoID");
  res.send("✅ Pedido actualizado");
}));

// Eliminar pedido
app.delete("/pedidos/:id", ruta(async (req, res) => {
  const pool = await getPool();
  await pool.request()
    .input("PedidoID", sql.Int, req.params.id)
    .query("DELETE FROM Pedidos WHERE PedidoID=@PedidoID");
  res.send("✅ Pedido eliminado");
}));

//Graficas
app.get("/estadisticas/pedidos", ruta(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT u.Nombre AS Usuario, COUNT(p.PedidoID) AS TotalPedidos
    FROM Usuarios u
    LEFT JOIN Pedidos p ON p.UsuarioID = u.UsuarioID
    GROUP BY u.Nombre
    ORDER BY TotalPedidos DESC
  `);
  res.json(result.recordset);
}));

//Correr servidor
app.listen(5000, () => {
  console.log("🚀 API corriendo en http://localhost:5000");
  console.log("📄 Abre http://localhost:5000/login.html");
});