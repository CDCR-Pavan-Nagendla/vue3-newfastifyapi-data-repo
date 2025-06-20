export default {
  // To properly setup the app, do the following
  // 1.) Update app name and roles below. Feel free to add app configuration below to use in the app.
  // 2.) Setup main-server bindings by copying the bindings in the .bindings folder into a folder titled "bindings" at the main-server root level.
  //     Enter the necessary binding info in each binding. If not using a binding (i.e. mongo, mssql, soms, etc.) remove the binding and comment
  //     out the corresponding plugin code in the plugins folder in the main-server. Plugins are auto-loaded so either remove plugin or comment out code if not using.
  // 3.) Setup ui Keycloak config in the public/config/config.json file. Make sure to point it to a DEV realm in Keycloak (will require MT team to create new Keycloak realm).
  // 4.) Update theme color based on color themes in app.vue. Feel free to customize theme color. App.vue controls light and dark modes. Theme color entered here controls
  //     controls color in the layout.js composable.
  // 5.) Update the app icon by creating an svg file and replace logo.svg in the ui/public folder.
  // 6.) Before starting docker servers for the first time, cd into the root scripts folder and run the setup_db_folders.sh script. This will setup the mongo db folders.
  //     This only needs to be done once before starting up the app for the first time.
  // 7.) After logging into the UI for the first time, you will need to manually update your mongo user record to include the user roles of System Admin and User. To do this
  //     add an the following objects to the roles array {value: "admin", label: "System Administrator"} and {value: "user", label: "User"}. Reload the page for the new
  //     roles to take affect.

  // To start up docker servers (i.e. mongo, redis, etc.), in terminal from the root => pnpm start-servers (to stop all servers => pnpm stop-servers)
  // To start up main-server either run main-server in debug mode (best for troubleshooting) or in terminal cd into main-server => pnpm dev
  // To start ui, in terminal from the root => pnpm ui

  // name - is the abbrievated name of app
  // longName - is the long name of app
  // Add userRoles as necessary, however do not replace or delete the admin user

  name: 'NAT',
  longName: 'New App Template',
  isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
  userRoles: [
    { code: 'admin', label: 'System Administrator', active: true },
    { code: 'user', label: 'User', active: true },
  ],
  themeColor: 'emerald',
};
