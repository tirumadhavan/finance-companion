const { createRemoteJWKSet, jwtVerify } = require('jose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const SUPABASE_PROJECT_URL = process.env.SUPABASE_URL;
if (!SUPABASE_PROJECT_URL) {
  console.error(
    '[auth middleware] FATAL: SUPABASE_URL is not set in backend/.env. ' +
    'JWT verification will fail for all requests.'
  );
}

const JWKS_URL = new URL('/auth/v1/.well-known/jwks.json', SUPABASE_PROJECT_URL || 'https://supabase.co');

// Cache the JWKS keystore for high-performance signature verification
const JWKS = createRemoteJWKSet(JWKS_URL);

/**
 * Supabase JWT Verification Middleware
 * Securely verifies access tokens using Supabase Auth JWKS.
 * Validates cryptographic signature, issuer, and expiry.
 * Derives authenticated user ID from token claims.
 */
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Missing or malformed Authorization header. Bearer token required.'
    });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Token was empty.'
    });
  }

  try {
    let payload;

    // Check if secret key is configured for HMAC verification (HS256)
    if (process.env.SUPABASE_JWT_SECRET) {
      try {
        const secret = new TextEncoder().encode(process.env.SUPABASE_JWT_SECRET);
        const verified = await jwtVerify(token, secret, {
          issuer: `${SUPABASE_PROJECT_URL}/auth/v1`,
          audience: 'authenticated',
          algorithms: ['HS256'],
          requiredClaims: ['exp', 'sub'],
        });
        payload = verified.payload;
      } catch (hmacErr) {
        // Fall back to JWKS if HMAC fails or token was signed asymmetrically
        const verified = await jwtVerify(token, JWKS, {
          issuer: `${SUPABASE_PROJECT_URL}/auth/v1`,
          audience: 'authenticated',
        });
        payload = verified.payload;
      }
    } else {
      // 1. Verify token signature against Supabase JWKS with expected issuer
      const verified = await jwtVerify(token, JWKS, {
        issuer: `${SUPABASE_PROJECT_URL}/auth/v1`,
        audience: 'authenticated',
      });
      payload = verified.payload;
    }

    // 2. Derive user info from verified claims
    if (!payload.sub || typeof payload.exp !== 'number' || payload.role !== 'authenticated') {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid token claims: missing subject identifier.'
      });
    }

    req.userId = payload.sub;
    req.userEmail = payload.email || null;
    req.userRole = payload.role || 'authenticated';

    next();
  } catch (err) {
    // Fail closed on any verification error (expired, altered signature, invalid issuer)
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Invalid, expired, or revoked access token.'
    });
  }
}

module.exports = {
  authenticateToken,
};
