package com.atalas.erp.controller;

import com.atalas.erp.config.JwtUtils;
import com.atalas.erp.dto.*;
import com.atalas.erp.model.*;
import com.atalas.erp.repository.TenantRepository;
import com.atalas.erp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", maxAge = 3600)
@SuppressWarnings("null")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final PasswordEncoder encoder;
    private final JwtUtils jwtUtils;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginRequest.getUsername(), loginRequest.getPassword()));

            SecurityContextHolder.getContext().setAuthentication(authentication);

            org.springframework.security.core.userdetails.User userPrincipal = 
                    (org.springframework.security.core.userdetails.User) authentication.getPrincipal();
            
            User user = userRepository.findByUsername(userPrincipal.getUsername()).orElseThrow();

            String jwt = jwtUtils.generateToken(userPrincipal, user.getTenant() != null ? user.getTenant().getId() : null);

            List<String> roles = userPrincipal.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(new LoginResponse(jwt,
                    user.getUsername(),
                    user.getEmail(),
                    user.getTenant() != null ? user.getTenant().getId() : null,
                    roles));
        } catch (DisabledException e) {
            return ResponseEntity.status(403).body(Map.of("message", "Compte en attente d'approbation ou désactivé."));
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body(Map.of("message", "Identifiants incorrects."));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody RegisterRequest signUpRequest) {
        if (userRepository.findByUsername(signUpRequest.getUsername()).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nom d'utilisateur déjà pris."));
        }

        if (userRepository.findByEmail(signUpRequest.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email déjà utilisé."));
        }

        // Resolve or create Tenant
        Tenant tenant = null;
        if (signUpRequest.getTenantName() != null && !signUpRequest.getTenantName().isBlank()) {
            tenant = tenantRepository.findByName(signUpRequest.getTenantName())
                    .orElseGet(() -> {
                        Tenant t = Tenant.builder()
                                .name(signUpRequest.getTenantName())
                                .active(true)
                                .build();
                        return tenantRepository.save(t);
                    });
        }

        // Map Roles
        Set<UserRole> roles = new HashSet<>();
        if (signUpRequest.getRoles() != null) {
            signUpRequest.getRoles().forEach(roleStr -> {
                try {
                    roles.add(UserRole.valueOf(roleStr));
                } catch (IllegalArgumentException e) {
                    roles.add(UserRole.ROLE_COMMERCIAL); // default fallback
                }
            });
        } else {
            roles.add(UserRole.ROLE_COMMERCIAL);
        }

        User user = User.builder()
                .username(signUpRequest.getUsername())
                .email(signUpRequest.getEmail())
                .password(encoder.encode(signUpRequest.getPassword()))
                .fullName(signUpRequest.getFullName())
                .roles(roles)
                .tenant(tenant)
                .status(UserStatus.PENDING) // Needs admin approval
                .build();

        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Utilisateur enregistré avec succès. En attente d'approbation par un administrateur."));
    }

    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getPendingUsers() {
        List<User> pendingUsers = userRepository.findByStatus(UserStatus.PENDING);
        List<Map<String, Object>> response = pendingUsers.stream().map(u -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("username", u.getUsername());
            map.put("email", u.getEmail());
            map.put("fullName", u.getFullName());
            map.put("tenantName", u.getTenant() != null ? u.getTenant().getName() : "N/A");
            map.put("roles", u.getRoles().stream().map(UserRole::name).collect(Collectors.toList()));
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/approve/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> approveUser(@PathVariable Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setStatus(UserStatus.APPROVED);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Utilisateur approuvé avec succès."));
    }

    @PostMapping("/reject/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> rejectUser(@PathVariable Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setStatus(UserStatus.REJECTED);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Utilisateur rejeté."));
    }
}
