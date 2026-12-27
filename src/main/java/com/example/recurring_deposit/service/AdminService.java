package com.example.recurring_deposit.service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.recurring_deposit.entity.Admin;
import com.example.recurring_deposit.repository.AdminRepository;

@Service
public class AdminService {
	private AdminRepository adminRepository;
	private PasswordEncoder passwordEncoder;
	AdminService(AdminRepository adminRepository,PasswordEncoder passwordEncoder){
		this.adminRepository = adminRepository;
		this.passwordEncoder = passwordEncoder;
	}
	
	public Admin RegistrationAdmin(Admin admin) {
	    admin.setId(null);        // juna admin overwrite hou naye
	    admin.setRole("ADMIN");   // role client kadun ghyaycha nahi
	    admin.setPassword(passwordEncoder.encode(admin.getPassword()));
	    return adminRepository.save(admin);
	}
}
