import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { AppComponent } from './app/app.component';
import { provideRouter } from '@angular/router';
import { HttpClientModule, provideHttpClient } from '@angular/common/http';
import { routes } from './app/app.routes';
import { importProvidersFrom } from '@angular/core';
// import { ReactiveFormsModule } from '@angular/forms';
// import { MatCardModule } from '@angular/material/card';
// import { MatFormFieldModule } from '@angular/material/form-field';
// import { MatInputModule } from '@angular/material/input';
// import { MatProgressBarModule } from '@angular/material/progress-bar';
// import { MatRadioModule } from '@angular/material/radio';
// import { MatButtonModule } from '@angular/material/button';
// import { MatExpansionModule } from '@angular/material/expansion';
// import { MatIconModule } from '@angular/material/icon';
// import { MatStepperModule } from '@angular/material/stepper';
// import { MatDividerModule } from '@angular/material/divider';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    // importProvidersFrom(
    //   MatCardModule,
    //   MatFormFieldModule,
    //   MatInputModule,
    //   MatProgressBarModule,
    //   MatRadioModule,
    //   MatButtonModule,
    //   MatExpansionModule,
    //   MatIconModule,
    //   MatStepperModule,
    //   MatDividerModule,
    //   ReactiveFormsModule
    // )
  ]
})
  .catch((err) => console.error(err));
