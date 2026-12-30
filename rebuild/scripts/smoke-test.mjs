const origin = new URL(process.env.SMOKE_BASE_URL ?? "http://localhost:4321");
const expected = [
  { path: "/", status: 200, contains: "FreeToolBox" },
  { path: "/image/", status: 200, contains: "Image Tools" },
  { path: "/image/compressor/", status: 200, contains: "Image Compressor" },
  { path: "/sitemap.xml", status: 200, contains: "/image/compressor/" },
  { path: "/robots.txt", status: 200, contains: "/sitemap.xml" },
  { path: "/unknown-category/", status: 404 },
  { path: "/image/does-not-exist/", status: 404 },
  { path: "/pdf/compressor/", status: 404 }
];

let failures = 0;

for (const test of expected) {
  const url = new URL(test.path, origin);
  try {
    const response = await fetch(url);
    const body = await response.text();
    const statusOk = response.status === test.status;
    const contentOk = !test.contains || body.includes(test.contains);
    if (statusOk && contentOk) {
      console.log(`PASS ${test.path} -> ${response.status}`);
    } else {
      failures++;
      console.error(
        `FAIL ${test.path}: expected status ${test.status}, got ${response.status}` +
        (test.contains && !contentOk ? `; missing content: ${JSON.stringify(test.contains)}` : "")
      );
    }
  } catch (error) {
    failures++;
    console.error(`FAIL ${test.path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const aliasUrl = new URL("/tools/compressor", origin);
try {
  const response = await fetch(aliasUrl, { redirect: "manual" });
  const location = response.headers.get("location");
  const target = location ? new URL(location, origin) : null;
  if (response.status === 308 && target?.pathname === "/image/compressor/") {
    console.log("PASS /tools/compressor -> 308 /image/compressor/");
  } else {
    failures++;
    console.error(
      `FAIL /tools/compressor: expected 308 to /image/compressor/, got ${response.status} to ${location ?? "(no location)"}`
    );
  }
} catch (error) {
  failures++;
  console.error(`FAIL /tools/compressor: ${error instanceof Error ? error.message : String(error)}`);
}

if (failures > 0) {
  console.error(`\\nSmoke test failed: ${failures} check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log("\\nSmoke test passed: all public route checks are green.");
}
