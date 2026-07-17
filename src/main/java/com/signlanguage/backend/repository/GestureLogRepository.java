package com.signlanguage.backend.repository;

import com.signlanguage.backend.entity.GestureLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GestureLogRepository extends JpaRepository<GestureLog, Long> {
    // Find latest entries first
    List<GestureLog> findAllByOrderByTimestampDesc();
}
