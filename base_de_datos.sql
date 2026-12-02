IF DB_ID('ResidenciaDB') IS NULL
    CREATE DATABASE ResidenciaDB;
GO

USE ResidenciaDB;
GO

IF OBJECT_ID('Usuarios') IS NULL
CREATE TABLE Usuarios
(
    UsuarioID INT IDENTITY(1,1) PRIMARY KEY,
    Nombre    NVARCHAR(100) NOT NULL,
    Email     NVARCHAR(100) NOT NULL UNIQUE,
    Password  NVARCHAR(255) NOT NULL DEFAULT '1234'
);
GO

IF OBJECT_ID('Categorias') IS NULL
CREATE TABLE Categorias
(
    CategoriaID INT IDENTITY(1,1) PRIMARY KEY,
    Nombre      NVARCHAR(100) NOT NULL UNIQUE,
    Descripcion NVARCHAR(255) NULL
);
GO

IF OBJECT_ID('Tareas') IS NULL
CREATE TABLE Tareas
(
    TareaID     INT IDENTITY(1,1) PRIMARY KEY,
    Titulo      NVARCHAR(200) NOT NULL,
    CategoriaID INT NOT NULL,
    UsuarioID   INT NOT NULL,
    Prioridad   NVARCHAR(10) NOT NULL DEFAULT 'Media',
    FechaLimite DATE NOT NULL,
    Estado      NVARCHAR(15) NOT NULL DEFAULT 'Pendiente',
    CONSTRAINT FK_Tareas_Categorias FOREIGN KEY (CategoriaID) REFERENCES Categorias(CategoriaID),
    CONSTRAINT FK_Tareas_Usuarios   FOREIGN KEY (UsuarioID)   REFERENCES Usuarios(UsuarioID),
    CONSTRAINT CK_Tareas_Prioridad  CHECK (Prioridad IN ('Alta', 'Media', 'Baja')),
    CONSTRAINT CK_Tareas_Estado     CHECK (Estado IN ('Pendiente', 'En proceso', 'Completada'))
);
GO

IF NOT EXISTS (SELECT 1 FROM Usuarios)
    INSERT INTO Usuarios (Nombre, Email, Password) VALUES
    ('Victor Cocom',  'victor@example.com',  '1234'),
    ('Monitor Uno',   'monitor1@example.com', '1234'),
    ('Monitor Dos',   'monitor2@example.com', '1234');

IF NOT EXISTS (SELECT 1 FROM Categorias)
    INSERT INTO Categorias (Nombre, Descripcion) VALUES
    ('Limpieza',      'Aseo de áreas comunes y habitaciones'),
    ('Mantenimiento', 'Reparaciones y revisión de instalaciones'),
    ('Disciplina',    'Rondas y cumplimiento del reglamento'),
    ('Actividades',   'Eventos y actividades de la residencia');

IF NOT EXISTS (SELECT 1 FROM Tareas)
    INSERT INTO Tareas (Titulo, CategoriaID, UsuarioID, Prioridad, FechaLimite, Estado) VALUES
    ('Limpiar la sala común',          1, 2, 'Media', '2026-11-30', 'Pendiente'),
    ('Revisar luces del pasillo',      2, 3, 'Alta',  '2026-11-27', 'En proceso'),
    ('Ronda nocturna',                 3, 2, 'Alta',  '2026-11-25', 'Completada'),
    ('Organizar noche de convivencia', 4, 1, 'Baja',  '2026-12-05', 'Pendiente');
GO
