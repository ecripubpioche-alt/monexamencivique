# Application « Préparer l’examen civique » avec comptes

L’inscription et la connexion reposent sur **Supabase** (gratuit pour démarrer) : il stocke les comptes, chiffre les mots de passe et **envoie l’email de confirmation**. Les intitulés de son interface peuvent légèrement varier.

1. Créez un projet sur supabase.com.
2. **SQL Editor** : collez le contenu de `supabase-setup.sql` et lancez-le (enregistre nom, prénom, âge, téléphone dans une table `profiles`).
3. **Authentication > Sign In / Providers > Email** : activez « Confirm email » (l’utilisateur doit cliquer sur le lien reçu).
4. **Authentication > URL Configuration** : mettez l’adresse de votre site dans *Site URL* et dans *Redirect URLs*.
5. **Authentication > SMTP Settings** : configurez un vrai service d’envoi (Brevo, Resend, Mailjet…). Sans cela, Supabase n’envoie des emails qu’aux membres de votre équipe, pas aux vrais utilisateurs.
6. **Authentication > Emails > Confirm signup** : traduisez le message, par exemple :
   - Objet : `Confirmez votre compte`
   - Corps : `<h2>Bienvenue {{ .Data.prenom }} !</h2><p>Votre compte a bien été créé. Confirmez votre adresse email :</p><p><a href="{{ .ConfirmationURL }}">Confirmer mon compte</a></p>`
7. Bouton **Connect** (en haut du projet) ou **Project Settings > API Keys** : copiez l’*URL du projet* et la clé **publishable** (`sb_publishable_…`, ou l’ancienne clé *anon*) dans `config.js`. Ne copiez jamais la clé *secret*.
8. Mettez le dossier en ligne en HTTPS (Netlify Drop, GitHub Pages, Cloudflare Pages), puis installez l’application depuis le navigateur.

Notes
- Le code ne conserve aucun mot de passe : seuls le jeton de session est gardé sur l’appareil.
- Ces comptes protègent l’accès à l’application, pas le contenu : les questions sont dans le code du site. Pour les protéger vraiment, il faudrait les servir depuis le serveur après connexion.
- Vous collectez des données personnelles : ajoutez une page de politique de confidentialité (RGPD) et un moyen de supprimer un compte.
