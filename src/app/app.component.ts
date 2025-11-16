import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

/* Forms */
import { ReactiveFormsModule } from '@angular/forms';

/* Material modules usados pela app shell e pelos templates filhos */
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

/* IMPORTANT: ALSO import MatFormFieldModule & MatInputModule so child templates can use them */
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/* If you use stepper/radio/card in child components but prefer to keep imports here,
   add them here too (or import them in the child component specifically). */
import { MatCardModule } from '@angular/material/card';
import { MatStepperModule } from '@angular/material/stepper';
import { MatRadioModule } from '@angular/material/radio';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,

    ReactiveFormsModule,

    /* Material modules (make directives available in templates rendered under AppComponent) */
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,

    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatStepperModule,
    MatRadioModule,
    MatExpansionModule,
    MatDividerModule,
    MatProgressBarModule
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'Calculadora TRL';
  anoAtual = new Date().getFullYear();
  opened = false;
  toggle() { this.opened = !this.opened; }
}
