const homepageURL = 'https://github.com/chenpx976/userscripts';

export function releaseOptions({ slug, version }) {
  const buildNumber = process.env.USERSCRIPT_BUILD_NUMBER;
  if (buildNumber !== undefined && !/^[1-9][0-9]*$/.test(buildNumber)) {
    throw new Error('USERSCRIPT_BUILD_NUMBER must be a positive integer');
  }

  const fileName = `${slug}.user.js`;
  const metaFileName = `${slug}.meta.js`;
  const latest = `${homepageURL}/releases/latest/download`;

  return {
    userscript: {
      version: buildNumber === undefined ? version : `${version}.${buildNumber}`,
      homepageURL,
      updateURL: `${latest}/${metaFileName}`,
      downloadURL: `${latest}/${fileName}`,
    },
    build: { fileName, metaFileName },
  };
}
