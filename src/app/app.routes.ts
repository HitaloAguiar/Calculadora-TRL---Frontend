import { Routes } from '@angular/router';
import { AvaliacaoTrlFormComponent } from './avaliacao-trl-form/avaliacao-trl-form.component';
import { AvaliacaoTrlResultadoComponent } from './avaliacao-trl-resultado/avaliacao-trl-resultado.component';

export const routes: Routes = [
  // rota base -> formulário
  { path: '', component: AvaliacaoTrlFormComponent },

  // rota nomeada
  { path: 'avaliacao-trl', component: AvaliacaoTrlFormComponent },

  // rota resultado
  { path: 'resultado', component: AvaliacaoTrlResultadoComponent }
];
