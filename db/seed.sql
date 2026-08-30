-- ============================================================
-- Datos demo (contraseña de todos los usuarios: demo1234)
-- Hash PBKDF2-SHA256, 100000 iteraciones
-- ============================================================

INSERT OR IGNORE INTO users (id, name, email, password_hash, role, phone) VALUES
  (1, 'Dra. Laura Méndez',    'laura@medicuidar.dev', 'pbkdf2$100000$obLD1OX2BxgpOktcbX6PkA==$wGvUJ2WgRPMeI70RUSWERB0kRxvlq35vd8xUmRspHXw=', 'doctor', '+34 600 111 222'),
  (2, 'Dr. Carlos Herrera',   'carlos@medicuidar.dev', 'pbkdf2$100000$obLD1OX2BxgpOktcbX6PkA==$wGvUJ2WgRPMeI70RUSWERB0kRxvlq35vd8xUmRspHXw=', 'doctor', '+34 600 333 444'),
  (3, 'Dra. Sofía Navarro',   'sofia@medicuidar.dev', 'pbkdf2$100000$obLD1OX2BxgpOktcbX6PkA==$wGvUJ2WgRPMeI70RUSWERB0kRxvlq35vd8xUmRspHXw=', 'doctor', '+34 600 555 666'),
  (4, 'Dr. Andrés Vidal',     'andres@medicuidar.dev', 'pbkdf2$100000$obLD1OX2BxgpOktcbX6PkA==$wGvUJ2WgRPMeI70RUSWERB0kRxvlq35vd8xUmRspHXw=', 'doctor', '+34 600 777 888'),
  (5, 'Paciente Demo',        'paciente@medicuidar.dev', 'pbkdf2$100000$obLD1OX2BxgpOktcbX6PkA==$wGvUJ2WgRPMeI70RUSWERB0kRxvlq35vd8xUmRspHXw=', 'patient', '+34 600 999 000');

INSERT OR IGNORE INTO doctors (id, user_id, specialty, bio, price_cents, rating, active) VALUES
  (1, 1, 'Cardiología', 'Cardióloga especialista en prevención y salud cardiovascular. 15 años de experiencia.', 6000, 4.9, 1),
  (2, 2, 'Medicina general', 'Médico de cabecera enfocado en atención primaria y seguimiento crónico.', 4500, 4.7, 1),
  (3, 3, 'Pediatría', 'Pediatra dedicada al cuidado integral de niños y adolescentes.', 5000, 4.8, 1),
  (4, 4, 'Dermatología', 'Dermatólogo clínico y estético, manejo de acné, manchas y revisiones de lunares.', 7000, 4.9, 1);

-- Disponibilidad semanal (lunes a viernes, 09:00 - 17:00, turnos de 30 min)
INSERT OR IGNORE INTO availability (doctor_id, day_of_week, start_time, end_time, slot_minutes) VALUES
  (1, 1, '09:00', '14:00', 30), (1, 3, '09:00', '14:00', 30), (1, 5, '09:00', '13:00', 30),
  (2, 1, '08:00', '16:00', 30), (2, 2, '08:00', '16:00', 30), (2, 4, '08:00', '16:00', 30),
  (3, 2, '09:00', '13:00', 30), (3, 3, '09:00', '13:00', 30), (3, 4, '09:00', '13:00', 30),
  (4, 1, '10:00', '15:00', 30), (4, 2, '10:00', '15:00', 30), (4, 5, '10:00', '14:00', 30);

-- Cita de ejemplo confirmada para el paciente demo
INSERT OR IGNORE INTO appointments (doctor_id, patient_id, date, start_time, end_time, reason, status, booked_by) VALUES
  (2, 5, '2026-08-17', '09:00', '09:30', 'Revisión general anual', 'confirmed', 'patient');