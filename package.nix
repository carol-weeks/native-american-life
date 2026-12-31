# SPDX-License-Identifier: AGPL-3.0-or-later
# Native American Life. Copyright (C) 2026 Carol and Josh (jhdrummer3).
{ lib, stdenv, gjs, gtk3, gobject-introspection, wrapGAppsHook3, gst_all_1, at-spi2-core
, gsettings-desktop-schemas, python3, espeak-ng, procps }:

stdenv.mkDerivation {
  pname = "native-american-life";
  version = "1.4.0";
  # The Windows and Android build folders are large and not needed here.
  src = lib.cleanSourceWith {
    src = lib.cleanSource ./.;
    filter = path: type: !(type == "directory" && baseNameOf path == "build");
  };
  nativeBuildInputs = [ wrapGAppsHook3 gobject-introspection ];
  buildInputs = [ gjs gtk3 at-spi2-core gsettings-desktop-schemas gst_all_1.gstreamer gst_all_1.gst-plugins-base gst_all_1.gst-plugins-good ];
  dontBuild = true;
  installPhase = ''
    runHook preInstall
    d=$out/share/native-american-life
    mkdir -p $d/www $d/linux $out/bin
    cp www/nations.js www/library.js www/healing.js www/leaders.js www/stories.js www/engine.js www/pages.js www/sounds.js www/draw.js $d/www/
    cp linux/main.js linux/makesounds.js linux/speak_helper.py linux/app_voices.py $d/linux/
    cat > $out/bin/native-american-life <<SH
    #!${stdenv.shell}
    exec ${gjs}/bin/gjs $d/linux/main.js "\$@"
    SH
    chmod +x $out/bin/native-american-life
    install -Dm644 data/org.sona.NativeAmericanLife.desktop $out/share/applications/org.sona.NativeAmericanLife.desktop
    install -Dm644 data/org.sona.NativeAmericanLife.svg $out/share/icons/hicolor/scalable/apps/org.sona.NativeAmericanLife.svg
    runHook postInstall
  '';
  preFixup = ''
    gappsWrapperArgs+=(--prefix PATH : ${lib.makeBinPath [ python3 espeak-ng procps gjs ]})
  '';
  meta = {
    description = "Native American Life: games, stories, facts, tests, cooking and music about Native nations, for blind and sighted people";
    license = lib.licenses.agpl3Plus;
    mainProgram = "native-american-life";
    platforms = lib.platforms.linux;
  };
}
