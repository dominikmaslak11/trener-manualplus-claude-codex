#!/bin/bash
# Autologowanie do XFCE, symulator w autostarcie i ikona na pulpicie. Użycie: ./instaluj.sh  (wymaga lightdm, xfce4, chromium i sudo)
set -e
T="$(cd "$(dirname "$0")" && pwd)/trener.py"; I="$(dirname "$(dirname "$T")")/linux/ikona.svg"; P="$(xdg-user-dir DESKTOP)"
mkdir -p ~/.config/autostart ~/.local/share/applications "$P"
printf '[Desktop Entry]\nType=Application\nName=Trener MANUALplus\nComment=Symulator tokarki 4110 i 620\nExec=%s\nIcon=%s\nTerminal=false\nCategories=Education;\n' "$T" "$I" > ~/.local/share/applications/trener-manualplus.desktop
install -m 755 ~/.local/share/applications/trener-manualplus.desktop ~/.config/autostart/
install -m 755 ~/.local/share/applications/trener-manualplus.desktop "$P/"
sudo mkdir -p /etc/lightdm/lightdm.conf.d
printf '# Trener MANUALplus: usuń ten plik, żeby wróciło pytanie o hasło\n[Seat:*]\nautologin-user=%s\nautologin-user-timeout=0\nautologin-session=xfce\nuser-session=xfce\n' "$USER" | sudo tee /etc/lightdm/lightdm.conf.d/50-trener-autologin.conf >/dev/null
echo "Gotowe. Symulator wystartuje po zalogowaniu."
