package com.example.recurring_deposit.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.recurring_deposit.entity.Admin;
import com.example.recurring_deposit.service.AdminService;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
	
	private AdminService adminService;
	AdminController(AdminService adminService){
		this.adminService = adminService;
	}
	
	@PostMapping("/register")
	public ResponseEntity<Admin>registerAdmin(@RequestBody Admin admin){
		Admin registerAdmin =adminService.RegistrationAdmin(admin);
		return ResponseEntity.status(HttpStatus.OK).body(registerAdmin);
	}
}
