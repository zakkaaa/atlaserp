package com.atalas.erp.dto;

import lombok.Data;
import java.util.Set;

@Data
public class RegisterRequest {
    private String username;
    private String email;
    private String password;
    private String fullName;
    private String tenantName; // Name of tenant if creating a new organization
    private Set<String> roles;
}
