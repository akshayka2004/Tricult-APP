/**
 * Windows limits paths to 260 characters, and native builds in a monorepo exceed it. This moves
 * the app's C++ build folder near the repository root and lets CMake shorten long object names.
 * Builds on macOS and Linux (including EAS) are not changed.
 */
const { withAppBuildGradle } = require("expo/config-plugins");

const MARK = "// tricult: short native paths";

const BLOCK = `
${MARK}
android {
    defaultConfig {
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=250"
            }
        }
    }
    externalNativeBuild {
        cmake {
            buildStagingDirectory file("\${rootDir}/../../../.local/cxx")
        }
    }
}
`;

module.exports = function withShortNativePaths(config) {
  if (process.platform !== "win32") return config;
  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(MARK)) mod.modResults.contents += BLOCK;
    return mod;
  });
};
