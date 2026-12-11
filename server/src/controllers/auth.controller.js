import * as authService from '../services/auth.service.js';

export async function register(req, res) {
  const session = await authService.register(req.body);

  res.status(201).json({
    success: true,
    data: session,
  });
}

export async function login(req, res) {
  const session = await authService.login(req.body);

  res.json({
    success: true,
    data: session,
  });
}

export async function getCurrentUser(req, res) {
  const user = await authService.getCurrentUser(req.user.id);

  res.json({
    success: true,
    data: user,
  });
}
