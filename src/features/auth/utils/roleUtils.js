export function getUserRoleNames(user) {
  if (!Array.isArray(user?.roles)) {
    return [];
  }

  return user.roles
    .map((role) => {
      if (typeof role === "string") {
        return role;
      }

      return role?.name;
    })
    .filter(Boolean);
}

export function userHasRole(user, roleName) {
  return getUserRoleNames(user).includes(roleName);
}