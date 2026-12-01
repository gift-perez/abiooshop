<?php

/*
 * Vercel entry point (vercel-php runtime, see vercel.json).
 * Static files in public/ are served by Vercel directly; every other request
 * runs Laravel's normal front controller.
 */

require __DIR__.'/../public/index.php';
