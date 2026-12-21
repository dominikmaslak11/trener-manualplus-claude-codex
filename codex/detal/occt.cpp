// Mały adapter do zainstalowanego interpretera Open CASCADE DRAW.
// Obiekt i wszystkie operacje udostępnia biblioteka. Nie kopiujemy układu jej klas.
#include <iostream>
#include <string>
class Draw_Interpretor {
public:
  void Init();
  int Eval(const char*);
  const char* Result() const;
};
class Draw {
public:
  static Draw_Interpretor& GetInterpretor();
  static void Commands(Draw_Interpretor&);
};
class DBRep { public: static void BasicCommands(Draw_Interpretor&); };
class GeometryTest { public: static void AllCommands(Draw_Interpretor&); };
class GeomliteTest { public: static void AllCommands(Draw_Interpretor&); };
class BRepTest { public: static void AllCommands(Draw_Interpretor&); };
class XSDRAWSTEP { public: static void Factory(Draw_Interpretor&); };
int main() {
  auto& interp = Draw::GetInterpretor();
  interp.Init();
  Draw::Commands(interp);
  DBRep::BasicCommands(interp);
  GeometryTest::AllCommands(interp);
  GeomliteTest::AllCommands(interp);
  BRepTest::AllCommands(interp);
  XSDRAWSTEP::Factory(interp);
  std::string cmd;
  while (std::getline(std::cin, cmd)) {
    if (interp.Eval(cmd.c_str())) {
      std::cerr << "DRAW: " << interp.Result() << std::endl;
      return 1;
    }
    std::cout << interp.Result() << std::endl;
  }
}
