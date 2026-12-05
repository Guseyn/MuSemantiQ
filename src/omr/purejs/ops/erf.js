'use strict'

/**
 * The error function, to about 1.2e-7 everywhere (Chebyshev fit of erfc,
 * Numerical Recipes' erfcc), well within float32.
 */

export default function erf (x) {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const erfc = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
    t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? 1 - erfc : erfc - 1
}
