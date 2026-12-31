# SPDX-License-Identifier: AGPL-3.0-or-later
# Many Nations With Sona. Copyright (C) 2026 Carol and Josh (jhdrummer3).
{ lib, stdenv, gjs, gtk3, gobject-introspection, wrapGAppsHook3, gst_all_1, at-spi2-core
, gsettings-desktop-schemas, python3, espeak-ng, procps }:

stdenv.mkDerivation {
  pname = "many-nations-with-sona";
  version = "1.1.0";
  src = lib.cleanSource ./.;
  nativeBuildInputs = [ wrapGAppsHook3 gobject-introspection ];
  buildInputs = [ gjs gtk3 at-spi2-core gsettings-desktop-schemas gst_all_1.gstreamer gst_all_1.gst-plugins-base gst_all_1.gst-plugins-good ];
  dontBuild = true;
  installPhase = ''
    runHook preInstall
    d=$out/share/many-nations-with-sona
    mkdir -p $d/www $d/linux $out/bin
    cp www/nations.js www/library.js www/stories.js www/engine.js www/pages.js www/sounds.js www/draw.js $d/www/
    cp linux/main.js linux/makesounds.js linux/speak_helper.py linux/app_voices.py $d/linux/
    cat > $out/bin/many-nations-with-sona <<SH
    #!${stdenv.shell}
    exec ${gjs}/bin/gjs $d/linux/main.js "\$@"
    SH
    chmod +x $out/bin/many-nations-with-sona
    install -Dm644 data/org.sona.ManyNations.desktop $out/share/applications/org.sona.ManyNations.desktop
    install -Dm644 data/org.sona.ManyNations.svg $out/share/icons/hicolor/scalable/apps/org.sona.ManyNations.svg
    runHook postInstall
  '';
  preFixup = ''
    gappsWrapperArgs+=(--prefix PATH : ${lib.makeBinPath [ python3 espeak-ng procps gjs ]})
  '';
  meta = {
    description = "Many Nations With Sona: games, stories, facts, tests, cooking and music about Native nations, for blind and sighted people";
    license = lib.licenses.agpl3Plus;
    mainProgram = "many-nations-with-sona";
    platforms = lib.platforms.linux;
  };
}
